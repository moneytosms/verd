package config

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"

	"github.com/pelletier/go-toml/v2"
	"github.com/pelletier/go-toml/v2/unstable"
)

// LangFields is the shared order for the Settings editor and CLI.
var LangFields = []string{"ext", "compile", "run", "template", "cf_compiler_id", "time_multiplier", "memory_multiplier", "float_eps", "debug_compile"}

// LangPreset supplies an editable local toolchain. It never guesses a remote compiler ID.
func LangPreset(name string) Lang {
	switch name {
	case "go":
		return Lang{Ext: "go", Compile: []string{"go", "build", "-o", "{bin}", "{src}"}, Run: []string{"{bin}"}}
	case "rust":
		return Lang{Ext: "rs", Compile: []string{"rustc", "-O", "-o", "{bin}", "{src}"}, Run: []string{"{bin}"}}
	case "java":
		return Lang{Ext: "java", Run: []string{"java", "{src}"}}
	case "javascript":
		return Lang{Ext: "js", Run: []string{"node", "{src}"}}
	}
	return Default().Lang[name]
}

func (l Lang) Fields() map[string]string {
	f := func(x float64) string { return strconv.FormatFloat(x, 'g', -1, 64) }
	return map[string]string{
		"ext": l.Ext, "compile": commandText(l.Compile), "run": commandText(l.Run), "template": l.Template,
		"debug_compile":  commandText(l.DebugCompile),
		"cf_compiler_id": strconv.Itoa(l.CFCompilerID), "time_multiplier": f(l.TimeMultiplier), "memory_multiplier": f(l.MemoryMultiplier), "float_eps": f(l.FloatEps),
	}
}

func commandText(a []string) string {
	for _, s := range a {
		if s == "" || strings.ContainsAny(s, " \t\n\"'") || strings.HasPrefix(s, "[") {
			b, _ := json.Marshal(a)
			return string(b)
		}
	}
	return strings.Join(a, " ")
}

// No shell expansion. JSON arrays retain spaces and quoting inside an argument.
func parseArgv(s string) ([]string, error) {
	s = strings.TrimSpace(s)
	if strings.HasPrefix(s, "[") {
		var a []string
		if err := json.Unmarshal([]byte(s), &a); err != nil {
			return nil, fmt.Errorf("want a JSON array of strings: %w", err)
		}
		return a, nil
	}
	if strings.ContainsAny(s, "\"'") {
		return nil, errors.New("use a JSON array for quoted arguments")
	}
	return strings.Fields(s), nil
}

var langID = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_+-]*$`)

// CheckLang validates without launching user-supplied commands.
func CheckLang(l Lang, look func(string) (string, error)) error {
	if !langID.MatchString(l.Ext) {
		return fmt.Errorf("ext: want a file extension without leading dot or path")
	}
	if l.CFCompilerID < 0 {
		return errors.New("cf_compiler_id cannot be negative")
	}
	for _, n := range []float64{l.TimeMultiplier, l.MemoryMultiplier, l.FloatEps} {
		if n < 0 || math.IsNaN(n) || math.IsInf(n, 0) {
			return errors.New("multipliers and float_eps must be finite and non-negative")
		}
	}
	check := func(label string, argv []string, required ...string) error {
		if len(argv) == 0 || argv[0] == "" {
			return fmt.Errorf("%s: empty command", label)
		}
		for _, a := range argv {
			if strings.ContainsRune(a, 0) {
				return fmt.Errorf("%s: invalid NUL character", label)
			}
		}
		for _, key := range required {
			if !slices.ContainsFunc(argv, func(s string) bool { return strings.Contains(s, key) }) {
				return fmt.Errorf("%s must include %s", label, key)
			}
		}
		if label == "run" && argv[0] == "{bin}" {
			return nil
		}
		if _, err := look(argv[0]); err != nil {
			return fmt.Errorf("%s: %s not on PATH", label, argv[0])
		}
		return nil
	}
	if len(l.DebugCompile) > 0 {
		if len(l.Compile) == 0 {
			return errors.New("debug_compile requires a compiled language")
		}
		if err := check("debug_compile", l.DebugCompile, "{src}", "{bin}"); err != nil {
			return err
		}
	}
	if len(l.Compile) > 0 {
		if err := check("compile", l.Compile, "{src}", "{bin}"); err != nil {
			return err
		}
		return check("run", l.Run, "{bin}")
	}
	if slices.ContainsFunc(l.Run, func(s string) bool { return strings.Contains(s, "{bin}") }) {
		return errors.New("run: {bin} needs a compile command")
	}
	return check("run", l.Run, "{src}")
}

func parseLangField(key, value string) (any, error) {
	switch key {
	case "ext":
		if !langID.MatchString(value) {
			return nil, errors.New("want a file extension without the dot")
		}
		return value, nil
	case "template":
		if strings.HasPrefix(value, "~/") {
			dir, err := os.UserHomeDir()
			if err != nil {
				return nil, err
			}
			value = filepath.Join(dir, value[2:])
		}
		return value, nil
	case "compile", "debug_compile", "run":
		return parseArgv(value)
	case "cf_compiler_id":
		return strconv.Atoi(value)
	case "time_multiplier", "memory_multiplier", "float_eps":
		return strconv.ParseFloat(value, 64)
	}
	return nil, fmt.Errorf("unknown language field %q", key)
}

// ChangeLang edits only the affected keys in an ordinary [lang.NAME] table.
// Unrelated comments, hand-formatted arrays, and unknown fields are left alone.
func ChangeLang(path, op, name string, fields map[string]string) error {
	if !langID.MatchString(name) || name == "ask" {
		return errors.New("use a language name with letters, digits, +, _ or - (not ask)")
	}
	cfg, err := Load(path)
	if err != nil {
		return err
	}
	_, exists := cfg.Lang[name]
	switch op {
	case "add":
		if exists {
			return fmt.Errorf("%s already exists; use edit", name)
		}
		preset := LangPreset(name).Fields()
		for k, v := range fields {
			preset[k] = v
		}
		fields = preset
	case "edit", "rm":
		if !exists {
			return fmt.Errorf("unknown language %q", name)
		}
		if op == "rm" {
			if _, builtin := Default().Lang[name]; !builtin && cfg.DefaultLang == name {
				return errors.New("change default_lang before removing this language")
			}
			if len(fields) != 0 {
				return errors.New("rm does not accept fields")
			}
		}
	default:
		return fmt.Errorf("unknown language operation %q", op)
	}
	b, err := readConfig(path)
	if err != nil {
		return err
	}
	changes := make(map[string]string, len(fields))
	for k, v := range fields {
		field, err := parseLangField(k, v)
		if err != nil {
			return fmt.Errorf("%s: %w", k, err)
		}
		line, err := toml.Marshal(map[string]any{k: field})
		if err != nil {
			return err
		}
		changes[k] = strings.TrimSuffix(string(line), "\n")
	}
	content, err := patchLang(b, name, changes, op == "rm")
	if err != nil {
		return err
	}
	if err = os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		return err
	}
	// Atomically replace the target, not a dotfiles symlink pointing to it.
	mode := os.FileMode(0600)
	if st, e := os.Lstat(path); e == nil {
		if st.Mode()&os.ModeSymlink != 0 {
			path, err = filepath.EvalSymlinks(path)
			if err != nil {
				return err
			}
			st, err = os.Stat(path)
			if err != nil {
				return err
			}
		}
		mode = st.Mode().Perm()
	}
	tmp, err := os.CreateTemp(filepath.Dir(path), ".verd-lang-*")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	if _, err = tmp.WriteString(content); err == nil {
		err = tmp.Chmod(mode)
	}
	if e := tmp.Close(); err == nil {
		err = e
	}
	if err != nil {
		return err
	}
	checked, err := Load(tmp.Name())
	if err != nil {
		return err
	}
	if op != "rm" {
		l := checked.Lang[name]
		if err = CheckLang(l, exec.LookPath); err != nil {
			return fmt.Errorf("%s: %w", name, err)
		}
		if l.Template != "" {
			if st, e := os.Stat(l.Template); e != nil || !st.Mode().IsRegular() {
				return fmt.Errorf("template %q is not a regular file", l.Template)
			}
		}
		for k, other := range checked.Lang {
			if name != k && l.Ext == other.Ext && cfg.Lang[name].Ext != l.Ext {
				return fmt.Errorf(".%s is already used by %s", l.Ext, k)
			}
		}
	}
	if cur, e := readConfig(path); e != nil || !bytes.Equal(cur, b) {
		return errors.New("config changed while editing; reload and try again")
	}
	return os.Rename(tmp.Name(), path)
}

func patchLang(b []byte, name string, changes map[string]string, remove bool) (string, error) {
	type edit struct {
		start, end int
		value      string
	}
	var edits []edit
	var p unstable.Parser
	p.Reset(b)
	in, found := false, false
	ins := -1
	for p.NextExpression() {
		n := p.Expression()
		var keys []string
		for it := n.Key(); it.Next(); {
			keys = append(keys, string(it.Node().Data))
		}
		switch n.Kind {
		case unstable.Table, unstable.ArrayTable:
			in = len(keys) == 2 && keys[0] == "lang" && keys[1] == name
			if in {
				found = true
				start := bytes.LastIndexByte(b[:n.Child().Raw.Offset], '\n') + 1
				end := len(b)
				if i := bytes.IndexByte(b[start:], '\n'); i >= 0 {
					end = start + i + 1
				}
				ins = end
				if remove {
					edits = append(edits, edit{start, end, ""})
				}
			}
		case unstable.KeyValue:
			if !in {
				continue
			}
			key := keys[0]
			line, changed := changes[key]
			if remove || changed {
				edits = append(edits, edit{int(n.Raw.Offset), int(n.Raw.Offset + n.Raw.Length), line})
				delete(changes, key)
			}
		}
	}
	if err := p.Error(); err != nil {
		return "", err
	}
	if !found && userLangTables(b)[name] {
		return "", errors.New("edit this inline or dotted language definition in config.toml, or convert it to [lang.NAME] first")
	}
	if remove && !found {
		return "", errors.New("built-in language is already at its default")
	}
	if !remove && len(changes) > 0 {
		var extra strings.Builder
		if !found {
			ins = len(b)
			if strings.Contains(name, "+") {
				name = strconv.Quote(name)
			}
			fmt.Fprintf(&extra, "\n[lang.%s]\n", name)
		} else if ins > 0 && b[ins-1] != '\n' {
			extra.WriteByte('\n')
		}
		for _, key := range LangFields {
			if line, ok := changes[key]; ok {
				extra.WriteString(line + "\n")
			}
		}
		edits = append(edits, edit{ins, ins, extra.String()})
	}
	slices.SortFunc(edits, func(a, b edit) int {
		if a.start == b.start {
			return a.end - b.end
		}
		return a.start - b.start
	})
	var out strings.Builder
	pos := 0
	for _, e := range edits {
		out.Write(b[pos:e.start])
		out.WriteString(e.value)
		pos = e.end
	}
	out.Write(b[pos:])
	return out.String(), nil
}
