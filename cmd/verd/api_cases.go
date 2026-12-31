package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"syscall"
	"unicode/utf8"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/practice"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/store"
	"github.com/moneytosms/verd/internal/workspace"
)

const (
	maxCaseField = 256 << 10
	maxCaseList  = 3 << 20 // all fields; JSON escaping must still fit the desktop's 8 MiB
)

var apiCustom = regexp.MustCompile(`^custom-[1-9][0-9]{0,5}$`)

type apiTestCase struct {
	Name     string `json:"name"`
	Custom   bool   `json:"custom"`
	Input    string `json:"input"`
	Expected string `json:"expected"`
	// Truncated: the text shown is not the file's, so it must not be saved back.
	Truncated bool `json:"truncated,omitempty"`
}
type apiCases struct {
	Name  string        `json:"name,omitempty"` // the saved test
	Tests []apiTestCase `json:"tests"`
}

// verd api cases list PATH | save PATH [--name custom-N] | delete PATH --name custom-N
func apiCaseAction(cfg config.Config, s *store.Store, args []string, in io.Reader) (apiCases, error) {
	r := apiCases{Tests: []apiTestCase{}}
	bad := usageError("expected list PATH, save PATH [--name custom-N] or delete PATH --name custom-N")
	name := ""
	if len(args) == 4 && args[2] == "--name" && args[0] != "list" {
		if name = args[3]; !apiCustom.MatchString(name) {
			return r, usageError("only custom-N tests can be changed; samples are read-only")
		}
		args = args[:2]
	}
	if len(args) != 2 || args[0] != "list" && args[0] != "save" && args[0] != "delete" || args[0] == "delete" && name == "" {
		return r, bad
	}
	ws := workspace.New(cfg.Workspace)
	ref, err := ws.Resolve(args[1], cfg.Lang)
	if err == nil {
		err = validateSolution(cfg, ref, false)
	}
	if err != nil {
		return r, problemError("workspace", err)
	}
	switch args[0] {
	case "save":
		input, expected, err := readCase(in)
		if err != nil {
			return r, problemError("source", err)
		}
		// SaveCase writes in place: a hard link could lead back to a sample.
		if name != "" {
			for _, ext := range []string{".in", ".ans"} {
				info, err := os.Lstat(filepath.Join(filepath.Dir(ref.Path), "tests", name+ext))
				if errors.Is(err, fs.ErrNotExist) {
					continue
				}
				if err != nil || !info.Mode().IsRegular() || info.Sys().(*syscall.Stat_t).Nlink != 1 {
					return r, problemError("workspace", errors.New("expected a regular, unlinked test file"))
				}
			}
		}
		if r.Name, err = ws.SaveCase(ref.Contest, ref.Index, name, input, expected); err != nil {
			return r, problemError("workspace", err)
		}
	case "delete":
		if err := ws.DeleteCustom(ref.Contest, ref.Index, name); err != nil {
			return r, problemError("workspace", err)
		}
	case "list":
		materializeSamples(ws, s, ref)
	}
	tests, err := ws.Tests(ref.Contest, ref.Index)
	if err != nil {
		return r, problemError("workspace", err)
	}
	budget := maxCaseList
	for _, t := range tests {
		c := apiTestCase{Name: t.Name, Custom: strings.HasPrefix(t.Name, "custom-")}
		for _, f := range []struct {
			path string
			to   *string
		}{{t.In, &c.Input}, {t.Ans, &c.Expected}} {
			text, cut, err := readPreview(f.path, min(maxCaseField, budget))
			if err != nil {
				return r, problemError("workspace", err)
			}
			budget -= len(text)
			*f.to, c.Truncated = text, c.Truncated || cut
		}
		r.Tests = append(r.Tests, c)
		if len(r.Tests) == 500 {
			break
		}
	}
	return r, nil
}

// Write cached samples that are not on disk yet, as `test` would. Listing is
// offline and works without them, so problems here are not failures.
func materializeSamples(ws workspace.Workspace, s *store.Store, ref workspace.Ref) {
	if practice.IsLesson(ref.Contest, ref.Index) {
		return
	}
	d, err := s.Detail(ref.Contest, ref.Index)
	if err != nil || d == nil || len(d.Samples) == 0 {
		return
	}
	have, err := ws.Tests(ref.Contest, ref.Index)
	if err != nil {
		return
	}
	n := 0
	for _, t := range have {
		if strings.HasPrefix(t.Name, "sample-") {
			n++
		}
	}
	if n < len(d.Samples) {
		_ = ws.WriteSamples(ref.Contest, ref.Index, []scrape.Sample(d.Samples))
	}
}

// readPreview returns at most limit bytes of a test file, cut at a rune boundary.
func readPreview(path string, limit int) (string, bool, error) {
	f, err := os.OpenFile(path, os.O_RDONLY|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0)
	if err != nil {
		return "", false, err
	}
	defer f.Close()
	if info, err := f.Stat(); err != nil || !info.Mode().IsRegular() {
		return "", false, errors.New("not a regular test file: " + filepath.Base(path))
	}
	b, err := io.ReadAll(io.LimitReader(f, int64(limit)+1))
	if err != nil {
		return "", false, err
	}
	cut := len(b) > limit
	if cut {
		b = b[:limit]
		for i := 0; i < utf8.UTFMax-1 && len(b) > 0; i++ {
			if r, n := utf8.DecodeLastRune(b); r != utf8.RuneError || n != 1 {
				break
			}
			b = b[:len(b)-1]
		}
	}
	return string(b), cut || !utf8.Valid(b) || bytes.IndexByte(b, 0) >= 0, nil
}

// readCase reads {"input","expected"}. Check the raw bytes: decoding would
// silently replace invalid UTF-8.
func readCase(in io.Reader) (string, string, error) {
	invalid := errors.New(`expected {"input","expected"}: UTF-8 text up to 1 MiB each, without NUL`)
	const limit = 13 << 20 // two 1 MiB fields, every byte escaped as \u00XX
	b, err := io.ReadAll(io.LimitReader(in, limit+1))
	if err != nil || len(b) > limit || !utf8.Valid(b) {
		return "", "", invalid
	}
	var v struct {
		Input    *string `json:"input"`
		Expected *string `json:"expected"`
	}
	d := json.NewDecoder(bytes.NewReader(b))
	d.DisallowUnknownFields()
	if d.Decode(&v) != nil || v.Input == nil || v.Expected == nil {
		return "", "", invalid
	}
	if _, err := d.Token(); err != io.EOF {
		return "", "", invalid
	}
	for _, s := range []string{*v.Input, *v.Expected} {
		if len(s) > maxSource || strings.IndexByte(s, 0) >= 0 {
			return "", "", invalid
		}
	}
	return *v.Input, *v.Expected, nil
}
