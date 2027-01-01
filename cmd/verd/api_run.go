package main

import (
	"context"
	"errors"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/store"
	"github.com/moneytosms/verd/internal/workspace"
)

type apiTestResult struct {
	ID           string       `json:"id"`
	Path         string       `json:"path"`
	Lang         string       `json:"lang"`
	Verdict      string       `json:"verdict"`
	Passed       int          `json:"passed"`
	Total        int          `json:"total"`
	Cached       bool         `json:"cached"`
	CompileError string       `json:"compile_error"`
	Tests        []apiCase    `json:"tests"`
	Diagnostics  []diagnostic `json:"diagnostics"`
	Truncated    bool         `json:"truncated"`
}
type apiCase struct {
	Name     string  `json:"name"`
	Verdict  string  `json:"verdict"`
	Input    string  `json:"input"`
	Expected string  `json:"expected"`
	Actual   string  `json:"actual"`
	Stderr   string  `json:"stderr"`
	TimeMS   int     `json:"time_ms"`
	MemoryMB float64 `json:"memory_mb"`
	Detail   string  `json:"detail"`
	Hint     string  `json:"hint"`
}
type diagnostic struct {
	File     string `json:"file"`
	Line     int    `json:"line"`
	Column   int    `json:"column"`
	Severity string `json:"severity"`
	Message  string `json:"message"`
}

// Match the current file only. Do not turn arbitrary stderr paths into editor
// navigation commands. Other formats stay available in compile_error/stderr.
var compilerLine = regexp.MustCompile(`^(.+?):([0-9]+)(?::([0-9]+))?:\s*(?:(fatal error|error|warning):\s*)?(.+)$`)

func (r *apiTestResult) addDiagnostic(file, line, column, severity, msg string) {
	if file != r.Path && file != filepath.Base(r.Path) {
		return
	}
	if len(r.Diagnostics) >= 32 {
		r.Truncated = true
		return
	}
	l, _ := strconv.Atoi(line)
	c, _ := strconv.Atoi(column)
	if l < 1 {
		return
	}
	if severity != "warning" {
		severity = "error"
	}
	if len(msg) > 1024 {
		msg = msg[:1024]
		r.Truncated = true
	}
	r.Diagnostics = append(r.Diagnostics, diagnostic{r.Path, l, max(1, c), severity, msg})
}

func apiTest(ctx context.Context, cfg config.Config, s *store.Store, path string) (apiTestResult, error) {
	r := apiTestResult{Tests: []apiCase{}, Diagnostics: []diagnostic{}}
	ref, err := workspace.New(cfg.Workspace).Resolve(path, cfg.Lang)
	if err == nil {
		err = validateSolution(cfg, ref, false)
	}
	if err != nil {
		return r, problemError("workspace", err)
	}
	prep, err := prepareTest(ctx, cfg, config.CacheDir(), detailFor(s, cf.New(cf.BaseURL)), modeFor(s), ref.Path)
	if err != nil {
		return r, problemError("test_setup", err)
	}
	p := cf.Problem{ContestID: ref.Contest, Index: ref.Index}
	r.ID, r.Lang, r.Path = asProblem(p, "").ID, ref.Lang, ref.Path
	// Cap previews, not the runner's comparison. Many noisy tests should still
	// fit through the desktop bridge. Totals always count every completed case.
	budget := 256 << 10
	clip := func(v string) string {
		n := min(len(v), 16<<10, budget)
		budget -= n
		if n < len(v) {
			r.Truncated = true
		}
		return v[:n]
	}
	for ev := range runRecorded(ctx, cfg, prep.spec) {
		switch ev.Kind {
		case runner.CompileFinished:
			r.Cached = ev.Cached && !ev.Interpreted
			r.CompileError = clip(ev.Err)
			if ev.Err != "" {
				for line := range strings.SplitSeq(r.CompileError, "\n") {
					if m := compilerLine.FindStringSubmatch(line); m != nil {
						r.addDiagnostic(m[1], m[2], m[3], m[4], m[5])
					}
				}
			}
		case runner.TestFinished:
			res := ev.Result
			r.Total++
			if res.Verdict == runner.AC {
				r.Passed++
			}
			if len(r.Tests) >= 500 {
				r.Truncated = true
				continue
			}
			ex := runner.Explain(res)
			if file, line, ok := strings.Cut(ex.Loc, ":"); ok && ex.Hint != "" {
				r.addDiagnostic(file, line, "1", "error", ex.Hint)
			}
			r.Tests = append(r.Tests, apiCase{res.Name, res.Verdict, clip(res.Input), clip(res.Expected), clip(res.Output), clip(res.Stderr), res.TimeMS, res.MemoryMB, clip(res.Detail()), clip(ex.Hint)})
		case runner.Done:
			r.Verdict = ev.Verdict
		}
	}
	if err := ctx.Err(); err != nil {
		return r, err
	}
	if r.Verdict == "" || (r.Verdict == runner.AC && r.Total != len(prep.spec.Tests)) {
		return r, problemError("runner", errors.New("incomplete test run"))
	}
	recordRun(s, ref, r.Verdict == runner.AC, time.Now())
	return r, nil
}
