package runner

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
)

// GCC and Clang can emit a dependency file while building. Don't overwrite
// dependency settings explicitly supplied by the user.
var depCompiler = regexp.MustCompile(`^(gcc|g\+\+|clang|clang\+\+|cc|c\+\+)(-[0-9.]+)?$`)

func trackHeaders(argv []string) bool {
	if !depCompiler.MatchString(filepath.Base(argv[0])) {
		return false
	}
	for _, arg := range argv[1:] {
		if strings.HasPrefix(arg, "-M") || arg == "--" {
			return false
		}
	}
	return true
}

// buildKey distinguishes identical source text in different workspaces, as
// well as compiler upgrades/replacements and changes to injected include paths.
func (r *run) buildKey() (string, error) {
	src, err := os.ReadFile(r.spec.Solution)
	if err != nil {
		return "", err
	}
	argv := expand(r.spec.Lang.Compile, r.vars())
	driver := argv[0]
	if strings.ContainsRune(driver, filepath.Separator) && !filepath.IsAbs(driver) {
		driver = filepath.Join(filepath.Dir(r.spec.Solution), driver)
	} else {
		driver, err = exec.LookPath(driver)
		if err != nil {
			return "", err
		}
	}
	driver, err = filepath.EvalSymlinks(driver)
	if err != nil {
		return "", err
	}
	info, err := os.Stat(driver)
	if err != nil {
		return "", err
	}
	h := sha256.New()
	fmt.Fprintf(h, "%q %q %q %d %d\n", r.spec.Solution, argv, driver, info.Size(), info.ModTime().UnixNano())
	for _, key := range []string{"CPATH", "C_INCLUDE_PATH", "CPLUS_INCLUDE_PATH", "LIBRARY_PATH", "SDKROOT"} {
		fmt.Fprintf(h, "%s=%q\n", key, os.Getenv(key))
	}
	h.Write(src)
	return filepath.Join(r.spec.CacheDir, hex.EncodeToString(h.Sum(nil))), nil
}

// gccDeps parses our single -MT verd rule, including folded lines and escaped
// spaces in paths. Malformed/unknown depfiles are cache misses, never build failures.
func gccDeps(data []byte) []string {
	s, ok := strings.CutPrefix(string(data), "verd:")
	if !ok {
		return nil
	}
	s = strings.ReplaceAll(s, "\\\n", " ")
	var out []string
	var word strings.Builder
	for i := 0; i < len(s); i++ {
		switch s[i] {
		case '\\':
			i++
			if i == len(s) {
				return nil
			}
			word.WriteByte(s[i])
		case ' ', '\t', '\r', '\n':
			if word.Len() > 0 {
				out = append(out, word.String())
				word.Reset()
			}
		case '$':
			if i+1 < len(s) && s[i+1] == '$' {
				i++
			}
			word.WriteByte('$')
		default:
			word.WriteByte(s[i])
		}
	}
	if word.Len() > 0 {
		out = append(out, word.String())
	}
	return out
}

// headerKey is the actual binary path. The previous dependency list is just
// an index; hash the local headers again on every lookup, even on rapid saves.
func headerKey(base, dir, depfile string) (string, bool) {
	data, err := os.ReadFile(depfile)
	if err != nil {
		return "", false
	}
	deps := gccDeps(data)
	if len(deps) == 0 {
		return "", false
	}
	h := sha256.New()
	for _, path := range deps {
		if !filepath.IsAbs(path) {
			path = filepath.Join(dir, path)
		}
		digest, ok := fileDigest(path)
		if !ok {
			return "", false
		}
		fmt.Fprintf(h, "%q %x\n", path, digest)
	}
	return base + "-" + hex.EncodeToString(h.Sum(nil)), true
}

// A live suite hashes two files per test, plus headers. Keep streaming large
// files without allocating a fresh 32 KiB copy buffer for every tiny sample.
var digestBuffers = sync.Pool{New: func() any { return new([32 << 10]byte) }}

func fileDigest(path string) ([]byte, bool) {
	f, err := os.Open(path)
	if err != nil {
		return nil, false
	}
	defer f.Close()
	h := sha256.New()
	buf := digestBuffers.Get().(*[32 << 10]byte)
	defer digestBuffers.Put(buf)
	// Hide os.File.WriteTo, which would bypass the supplied buffer.
	if _, err = io.CopyBuffer(h, struct{ io.Reader }{f}, buf[:]); err != nil {
		return nil, false
	}
	return h.Sum(nil), true
}

// SourceDigest shares the runner's streamed SHA-256 with local failure replay.
func SourceDigest(path string) ([]byte, bool) { return fileDigest(path) }

// suiteKey is a UI-only identity. Merging partial runs requires the same
// executable, comparison settings, cases and expected output. Custom checkers
// can read arbitrary files, so never merge their partial verdicts.
func (r *run) suiteKey() string {
	s := r.spec
	if len(s.Checker) != 0 {
		return ""
	}
	s.Only, s.Live, s.OnFailure = nil, false, nil
	h := sha256.New()
	fmt.Fprintf(h, "%q %#v\n", r.bin, s)
	if len(s.Lang.Compile) == 0 {
		digest, ok := fileDigest(s.Solution)
		if !ok {
			return ""
		}
		h.Write(digest)
	}
	for _, test := range s.Tests {
		for _, path := range []string{test.In, test.Ans} {
			digest, ok := fileDigest(path)
			if !ok {
				return ""
			}
			h.Write(digest)
		}
	}
	return hex.EncodeToString(h.Sum(nil))
}
