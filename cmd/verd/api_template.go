package main

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

type apiTemplateResult struct {
	Lang string `json:"lang"`
	// Changed is false when there was nothing to undo or reset.
	Changed bool `json:"changed"`
}

// apiTemplate makes a solution the start of every new file in its language, or takes that back.
// What it replaces is kept beside it, so one undo is always possible.
func apiTemplate(cfg config.Config, args []string) (apiTemplateResult, error) {
	var r apiTemplateResult
	if len(args) < 2 || len(args) > 3 || (args[0] == "save") != (len(args) == 3) {
		return r, usageError("expected save FILE LINE, undo FILE or reset FILE")
	}
	ref, err := workspace.New(cfg.Workspace).Resolve(args[1], cfg.Lang)
	if err == nil {
		err = validateSolution(cfg, ref, false)
	}
	if err != nil {
		return r, problemError("workspace", err)
	}
	l := cfg.Lang[ref.Lang]
	r.Lang = ref.Lang
	if l.Template != "" {
		return r, problemError("template", errors.New("your config.toml names a template for this language: "+l.Template+". Edit that file instead"))
	}
	path := filepath.Join(cfg.TemplatesPath(), ref.Lang+"."+l.Ext)
	before := path + ".before"
	switch args[0] {
	case "save":
		line, err := strconv.Atoi(args[2])
		if err != nil || line < 1 {
			return r, usageError("LINE is a number from 1")
		}
		src, err := os.ReadFile(ref.Path)
		if err != nil {
			return r, problemError("template", err)
		}
		text := asTemplate(string(src), line, cf.Problem{ContestID: ref.Contest, Index: ref.Index}, cfg.Handle)
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			return r, problemError("template", err)
		}
		if err := os.Rename(path, before); errors.Is(err, fs.ErrNotExist) {
			err = os.Remove(before)
			if err != nil && !errors.Is(err, fs.ErrNotExist) {
				return r, problemError("template", err)
			}
		} else if err != nil {
			return r, problemError("template", err)
		}
		if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
			return r, problemError("template", err)
		}
		r.Changed = true
	case "undo":
		err := os.Rename(before, path)
		if errors.Is(err, fs.ErrNotExist) {
			err = os.Remove(path)
		}
		if err != nil && !errors.Is(err, fs.ErrNotExist) {
			return r, problemError("template", err)
		}
		r.Changed = err == nil
	case "reset":
		err := os.Rename(path, before)
		if err != nil && !errors.Is(err, fs.ErrNotExist) {
			return r, problemError("template", err)
		}
		r.Changed = err == nil
	default:
		return r, usageError("expected save, undo or reset")
	}
	return r, nil
}

var (
	commentLine = regexp.MustCompile(`^\s*(//|#(\s|$)|/\*|\*)`)
	dateStamp   = regexp.MustCompile(`\b20\d\d-\d\d-\d\d\b`)
	timeStamp   = regexp.MustCompile(`\b\d\d:\d\d\b`)
)

// asTemplate turns a solution into a Template: braces that would mean something to Go's
// templates are quoted, the opening comment names each new problem, and the editor
// starts at the end of the line given.
func asTemplate(src string, line int, p cf.Problem, handle string) string {
	lines := strings.Split(strings.ReplaceAll(src, "\r\n", "\n"), "\n")
	opening := true
	for i, l := range lines {
		l = strings.ReplaceAll(l, "{{", `{{"{{"}}`)
		if opening = opening && commentLine.MatchString(l); opening {
			l = strings.ReplaceAll(l, p.URL(), "{{.Problem.URL}}")
			if at := strings.Index(l, p.Code()+" "); at >= 0 && !strings.Contains(l, "{{.") {
				l = l[:at] + "{{.Problem.ID}} {{.Problem.Name}}"
			}
			if handle != "" {
				l = strings.ReplaceAll(l, handle, "{{.Handle}}")
			}
			l = dateStamp.ReplaceAllString(l, "{{.Date}}")
			l = timeStamp.ReplaceAllString(l, "{{.Time}}")
		} else if i == line-1 {
			l += "{{cursor}}"
		}
		lines[i] = l
	}
	return strings.Join(lines, "\n")
}
