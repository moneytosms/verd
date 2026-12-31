package workspace

import (
	"bytes"
	"embed"
	"errors"
	"fmt"
	"github.com/moneytosms/verd/internal/cf"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"text/template"
	"time"

	"github.com/moneytosms/verd/internal/config"
)

//go:embed templates/*
var defaultTemplates embed.FS

//go:embed include/*
var includeFiles embed.FS

// EnsureInclude writes the shipped headers (debug.h) into config.IncludeDir, replacing stale copies.
func EnsureInclude() error {
	dir := config.IncludeDir()
	ents, _ := includeFiles.ReadDir("include")
	for _, e := range ents {
		b, _ := includeFiles.ReadFile("include/" + e.Name())
		if cur, err := os.ReadFile(filepath.Join(dir, e.Name())); err == nil && bytes.Equal(cur, b) {
			continue
		}
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
		if err := os.WriteFile(filepath.Join(dir, e.Name()), b, 0o644); err != nil {
			return err
		}
	}
	return nil
}

// EnsureEditorFlags writes <root>/compile_flags.txt so clangd resolves #include "debug.h" and sees LOCAL.
func (w Workspace) EnsureEditorFlags() error {
	want := []byte("-std=c++20\n-DLOCAL\n-I" + config.IncludeDir() + "\n")
	path := filepath.Join(w.Root, "compile_flags.txt")
	if cur, err := os.ReadFile(path); err == nil && (bytes.Equal(cur, want) || !bytes.Contains(cur, []byte("-DLOCAL"))) {
		return nil // current, or the user's own file
	}
	if err := os.MkdirAll(w.Root, 0o755); err != nil {
		return err
	}
	return os.WriteFile(path, want, 0o644)
}

// TemplateVars are the values available to a Template.
type TemplateVars struct {
	Problem struct{ ID, Name, URL string }
	Contest int
	Index   string
	Handle  string
	Date    string // 2006-01-02
	Time    string // 15:04
	// DateTime is "2006-01-02 15:04".
	DateTime string
	// Single is set when the statement is known to hold one test per input, so there is no count to read.
	Single bool
}

func NewVars(contest int, index, name, handle string, now time.Time) TemplateVars {
	var v TemplateVars
	p := cf.Problem{ContestID: contest, Index: index}
	v.Problem.ID = p.Code()
	v.Problem.Name = name
	v.Problem.URL = p.URL()
	v.Contest, v.Index, v.Handle = contest, index, handle
	v.Date, v.Time, v.DateTime = now.Format("2006-01-02"), now.Format("15:04"), now.Format("2006-01-02 15:04")
	return v
}

const cursorMarker = "\x00verd-cursor\x00"

// RenderTemplate executes a Go text/template. `{{cursor}}` marks where the editor cursor starts:
// it is stripped from the output and its 1-based line returned (1 if the Template has none).
func RenderTemplate(src string, v TemplateVars) (text string, cursorLine int, err error) {
	t, err := template.New("solution").Funcs(template.FuncMap{"cursor": func() string { return cursorMarker }}).Parse(src)
	if err != nil {
		return "", 0, err
	}
	var b strings.Builder
	if err := t.Execute(&b, v); err != nil {
		return "", 0, err
	}
	text, cursorLine = b.String(), 1
	if i := strings.Index(text, cursorMarker); i >= 0 {
		cursorLine = strings.Count(text[:i], "\n") + 1
		text = strings.Replace(text, cursorMarker, "", 1)
	}
	return text, cursorLine, nil
}

// templateFile is the file name a language's Template has in the templates directory.
func templateFile(langKey string, l config.Lang) string { return langKey + "." + l.Ext }

// kinds of Template besides the Solution's own: stress-testing helpers.
var kinds = []string{"", "gen.", "brute."}

// LoadKindTemplate is LoadTemplate for "gen." or "brute." Templates.
func LoadKindTemplate(dir, kind, langKey string, l config.Lang) (string, error) {
	name := kind + templateFile(langKey, l)
	if b, err := os.ReadFile(filepath.Join(dir, name)); err == nil {
		return string(b), nil
	}
	b, _ := defaultTemplates.ReadFile("templates/" + name)
	return string(b), nil
}

// EnsureKind creates <kind>main-style helper "gen.<ext>" / "brute.<ext>" in the Problem dir if absent.
func (w Workspace) EnsureKind(contest int, index, kind string, l config.Lang, tmpl string) (string, error) {
	path := filepath.Join(w.Dir(contest, index), kind+l.Ext)
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return "", err
	}
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o644)
	if errors.Is(err, fs.ErrExist) {
		return path, nil
	}
	if err != nil {
		return "", err
	}
	defer f.Close()
	_, err = f.WriteString(tmpl)
	return path, err
}

// LoadTemplate returns the user's Template from dir if present, else the embedded default
// (empty if the language has none).
func LoadTemplate(dir, langKey string, l config.Lang) (string, error) {
	name := templateFile(langKey, l)
	if b, err := os.ReadFile(filepath.Join(dir, name)); err == nil {
		return string(b), nil
	} else if !errors.Is(err, fs.ErrNotExist) {
		return "", err
	}
	if b, err := defaultTemplates.ReadFile("templates/" + name); err == nil {
		return string(b), nil
	}
	return "", nil
}

// LoadShortTemplate is LoadTemplate with a few plain lines in place of the full default.
// A Template of the user's own still wins.
func LoadShortTemplate(dir, langKey string, l config.Lang) (string, error) {
	name := templateFile(langKey, l)
	if _, err := os.Stat(filepath.Join(dir, name)); errors.Is(err, fs.ErrNotExist) {
		if b, err := defaultTemplates.ReadFile("templates/short." + name); err == nil {
			return string(b), nil
		}
	}
	return LoadTemplate(dir, langKey, l)
}

// Indented makes load's built-in Templates use unit for each level. A Template of the
// user's own is left as it was written.
func Indented(unit string, load func(string, string, config.Lang) (string, error)) func(string, string, config.Lang) (string, error) {
	return func(dir, langKey string, l config.Lang) (string, error) {
		text, err := load(dir, langKey, l)
		if err != nil {
			return "", err
		}
		if _, err := os.Stat(filepath.Join(dir, templateFile(langKey, l))); !errors.Is(err, fs.ErrNotExist) {
			return text, nil
		}
		lines := strings.Split(text, "\n")
		for i, line := range lines {
			body := strings.TrimLeft(line, " ")
			deep := len(line) - len(body)
			lines[i] = strings.Repeat(unit, deep/4) + strings.Repeat(" ", deep%4) + body
		}
		return strings.Join(lines, "\n"), nil
	}
}

// InitTemplates writes the embedded default Templates into dir, skipping files that exist unless force.
// It returns the paths written.
func InitTemplates(dir string, langs map[string]config.Lang, force bool) ([]string, error) {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, err
	}
	if err := EnsureInclude(); err != nil {
		return nil, err
	}
	var keys []string
	for k := range langs {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	var written []string
	for _, k := range keys {
		for _, kind := range kinds {
			name := kind + templateFile(k, langs[k])
			b, err := defaultTemplates.ReadFile("templates/" + name)
			if err != nil {
				continue // no shipped default for this language
			}
			path := filepath.Join(dir, name)
			if _, err := os.Stat(path); err == nil && !force {
				continue
			}
			if err := os.WriteFile(path, b, 0o644); err != nil {
				return written, err
			}
			written = append(written, path)
		}
	}
	return written, nil
}

// Ensure returns the Solution path for a Problem and language, creating it from tmpl if absent.
// An existing Solution is never overwritten: created=false and the cursor starts at line 1.
func (w Workspace) Ensure(contest int, index, langKey string, l config.Lang, tmpl string, v TemplateVars) (path string, cursorLine int, created bool, err error) {
	dir := w.Dir(contest, index)
	path = filepath.Join(dir, "main."+l.Ext)
	if err := EnsureInclude(); err != nil {
		return "", 0, false, err
	}
	if err := w.EnsureEditorFlags(); err != nil {
		return "", 0, false, err
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", 0, false, err
	}
	text, line, err := RenderTemplate(tmpl, v)
	if err != nil {
		return "", 0, false, fmt.Errorf("template for %s: %w", langKey, err)
	}
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o644)
	if errors.Is(err, fs.ErrExist) {
		return path, 1, false, nil
	}
	if err != nil {
		return "", 0, false, err
	}
	defer f.Close()
	if _, err := f.WriteString(text); err != nil {
		return "", 0, false, err
	}
	return path, line, true, nil
}

// Warning returns a note when the Workspace is on a slow Windows mount under WSL, else "".
func Warning(root string, wsl bool) string {
	if wsl && strings.HasPrefix(filepath.ToSlash(root), "/mnt/") {
		return "workspace is under /mnt/ (slow I/O under WSL); consider a path in the Linux filesystem"
	}
	return ""
}
