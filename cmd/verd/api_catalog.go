package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/practice"
	"github.com/moneytosms/verd/internal/refresh"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/store"
	"github.com/moneytosms/verd/internal/workspace"
)

type apiProblem struct {
	ID     string   `json:"id"`
	Source string   `json:"source"`
	Name   string   `json:"name"`
	Rating int      `json:"rating"`
	Tags   []string `json:"tags"`
	URL    string   `json:"url"`
	Status string   `json:"status"`
}
type apiPage struct {
	Total    int          `json:"total"`
	Problems []apiProblem `json:"problems"`
}
type apiSample struct {
	Input  string `json:"input"`
	Output string `json:"output"`
}
type apiDetail struct {
	apiProblem
	Statement     string                 `json:"statement"`
	Samples       []apiSample            `json:"samples"`
	TimeLimitMS   int                    `json:"time_limit_ms"`
	MemoryLimitMB int                    `json:"memory_limit_mb"`
	Interactive   bool                   `json:"interactive"`
	Rich          []scrape.StatementNode `json:"rich,omitempty"`
}
type apiSolution struct {
	ID   string `json:"id"`
	Path string `json:"path"`
	Line int    `json:"line"`
	Lang string `json:"lang"`
}

func asProblem(p cf.Problem, status string) apiProblem {
	out := apiProblem{p.Code(), p.Source(), p.Name, p.Rating, p.Tags, p.URL(), status}
	if out.Tags == nil {
		out.Tags = []string{}
	}
	if out.Source == cf.SourceCSES {
		out.ID = "cses:" + strconv.Itoa(p.ContestID)
	}
	if practice.IsLesson(p.ContestID, p.Index) {
		out.Source = "local"
		out.URL = ""
	}
	return out
}

func apiList(ctx context.Context, cfg config.Config, s *store.Store, hide blind, args []string) (apiPage, error) {
	var q store.CatalogQuery
	flags := flag.NewFlagSet("list", flag.ContinueOnError)
	flags.SetOutput(io.Discard)
	flags.StringVar(&q.Query, "query", "", "name, ID or tag")
	flags.IntVar(&q.Limit, "limit", 50, "page size")
	flags.IntVar(&q.Offset, "offset", 0, "records to skip")
	flags.StringVar(&q.Source, "source", "", "cf or cses")
	flags.StringVar(&q.Status, "status", "", "solved, attempted, or unsolved")
	flags.IntVar(&q.MaxRating, "max-rating", 0, "positive rating ceiling")
	refreshList := flags.Bool("refresh", false, "refresh expired catalogs")
	if err := flags.Parse(args); err != nil {
		return apiPage{}, usageError(err.Error())
	}
	if flags.NArg() != 0 || q.Limit < 1 || q.Limit > 500 || q.Offset < 0 || len(q.Query) > 256 || q.MaxRating < 0 {
		return apiPage{}, usageError("expected list flags: limit 1 to 500, non-negative offset and rating, query up to 256 bytes")
	}
	if q.Source != "" && q.Source != cf.SourceCF && q.Source != cf.SourceCSES {
		return apiPage{}, usageError("expected cf or cses")
	}
	if q.Status != "" && q.Status != "unsolved" && q.Status != "solved" && q.Status != "attempted" {
		return apiPage{}, usageError("unknown status")
	}
	q.Query = strings.TrimSpace(q.Query)
	if *refreshList {
		ctx, cancel := context.WithTimeout(ctx, 35*time.Second)
		defer cancel()
		now := time.Now()
		if q.Source == cf.SourceCF || (q.Source == "" && cfg.SourceCF) {
			if _, err := refresh.Problemset(ctx, s, cf.New(cf.BaseURL), now); err != nil {
				return apiPage{}, problemError("refresh", err)
			}
		}
		if q.Source == cf.SourceCSES || (q.Source == "" && cfg.SourceCSES) {
			if _, err := refresh.Source(ctx, s, cf.SourceCSES, now); err != nil {
				return apiPage{}, problemError("refresh", err)
			}
		}
	}
	entries, n, err := s.Catalog(ctx, q)
	if err != nil {
		return apiPage{}, problemError("store", err)
	}
	page := apiPage{Total: n, Problems: make([]apiProblem, 0, len(entries))}
	for _, e := range entries {
		hide.apply(&e.Problem, &e.Status)
		page.Problems = append(page.Problems, asProblem(e.Problem, e.Status))
	}
	return page, nil
}

var apiIndex = regexp.MustCompile(`^[A-Z][A-Z0-9]{0,7}$`)
var apiID = regexp.MustCompile(`^([1-9][0-9]{0,8})([A-Z][A-Z0-9]{0,7})$`)
var apiCSES = regexp.MustCompile(`^CSES:?([1-9][0-9]{0,8})$`)

func parseTarget(arg string) (cf.Problem, error) {
	if arg == practice.LessonID {
		return cf.Problem{Index: "First", Name: practice.LessonName}, nil
	}
	if m := apiID.FindStringSubmatch(strings.ToUpper(arg)); m != nil {
		return bridge.ParseURL("https://codeforces.com/problemset/problem/" + m[1] + "/" + m[2])
	}
	if m := apiCSES.FindStringSubmatch(strings.ToUpper(arg)); m != nil {
		return bridge.ParseURL("https://cses.fi/problemset/task/" + m[1])
	}
	return bridge.ParseURL(arg)
}

func apiTarget(ctx context.Context, cfg config.Config, s *store.Store, hide blind, action string, args []string) (any, error) {
	rich := action == "problem" && len(args) == 2 && args[1] == "--rich"
	if rich {
		args = args[:1]
	}
	lang := cfg.CLIDefaultLang()
	load := workspace.LoadTemplate
	indent := ""
	if n := len(args); action == "edit" && n > 2 && args[n-2] == "--indent" {
		unit, ok := map[string]string{"2": "  ", "4": "    ", "tab": "\t"}[args[n-1]]
		if !ok {
			return nil, usageError("--indent takes 2, 4 or tab")
		}
		indent, args = unit, args[:n-2]
	}
	if action == "edit" && len(args) > 1 && args[len(args)-1] == "--short" {
		load = workspace.LoadShortTemplate
		args = args[:len(args)-1]
	}
	if indent != "" {
		load = workspace.Indented(indent, load)
	}
	if action == "edit" && len(args) == 3 && args[1] == "--lang" {
		lang = args[2]
		args = args[:1]
	}
	if len(args) != 1 {
		return nil, usageError("expected an ID or official problem URL")
	}
	p, err := parseTarget(args[0])
	if err != nil {
		return nil, usageError("expected 1900A, cses:1068, 0First or an official problem URL")
	}
	status := "unsolved"
	entries, _, err := s.Catalog(ctx, store.CatalogQuery{Key: &p, Limit: 1})
	if err != nil {
		return nil, problemError("store", err)
	}
	if len(entries) != 0 {
		e := entries[0]
		status = e.Status
		e.Problem.Gym = p.Gym
		e.Problem.Live = !p.Gym && (p.Live || e.Problem.Live)
		p = e.Problem
	} else if st, err := s.Statuses(); err == nil { // solved, but not in the cached list
		status = statusWord(st[fmt.Sprintf("%d%s", p.ContestID, p.Index)])
	}
	hide.apply(&p, &status)
	summary := asProblem(p, status)
	local := practice.IsLesson(p.ContestID, p.Index)
	if action == "edit" {
		ref, err := solutionRef(cfg, p, lang)
		if err != nil {
			return nil, problemError("language", err)
		}
		if err = validateSolution(cfg, ref, true); err != nil {
			return nil, problemError("workspace", err)
		}
		solution := apiSolution{ID: summary.ID, Lang: lang, Line: 1}
		if local {
			lesson, err := practice.Start(cfg, lang)
			if err != nil {
				return nil, problemError("workspace", err)
			}
			solution.Path = lesson.Path
		} else {
			solution.Path, solution.Line, err = startSolution(cfg, p, lang, singleTest(s, p), load)
			if err != nil {
				return nil, problemError("workspace", err)
			}
		}
		return solution, nil
	}
	var d *scrape.Detail
	if local {
		d = practice.LessonDetail()
	} else {
		d, err = refresh.Detail(ctx, s, cf.New(cf.BaseURL), p, false, time.Now())
		if err != nil {
			return nil, problemError("detail", err)
		}
	}
	text, err := scrape.PlainStatement(d.Statement)
	if err != nil {
		return nil, problemError("detail", err)
	}
	r := apiDetail{summary, text, make([]apiSample, 0, len(d.Samples)), d.TimeLimitMS, d.MemoryLimitMB, d.Interactive, nil}
	if rich && !local {
		r.Rich = scrape.RichStatement(d.Statement, summary.URL)
	}
	for _, sample := range d.Samples {
		r.Samples = append(r.Samples, apiSample{sample.Input, sample.Output})
	}
	return r, nil
}

var manyTests = regexp.MustCompile(`(?i)(number of (the |independent )?(test ?cases?|tests|data ?sets?|scenarios)\b|(multiple|several) (independent )?(test ?cases|tests\b|data ?sets)|(test ?cases|tests|data ?sets|blocks) follow|(consists of|contains) \S+ (independent )?test ?cases)`)

// severalTests reports whether the input starts with a number of tests. "Each test case" alone
// does not say so: some problems write it about their only one.
func severalTests(statement string) bool {
	return manyTests.MatchString(strings.Join(strings.Fields(tagRE.ReplaceAllString(statement, " ")), " "))
}

// singleTest reports whether a cached statement clearly has one test per input. Unknown is false:
// the usual loop then stays.
func singleTest(s *store.Store, p cf.Problem) bool {
	d, err := s.Detail(p.ContestID, p.Index)
	return err == nil && d != nil && len(d.Statement) > 0 && !severalTests(d.Statement)
}

// Accept canonical main.<ext> only, not a sibling helper, arbitrary path or
// symlink out of the workspace. The user's workspace root may itself be a link.
func validateSolution(cfg config.Config, ref workspace.Ref, create bool) error {
	ws := workspace.New(cfg.Workspace)
	lang := cfg.Lang[ref.Lang]
	if lang.Ext == "" || filepath.Base(lang.Ext) != lang.Ext || len(lang.Run) == 0 {
		return fmt.Errorf("invalid language profile %q", ref.Lang)
	}
	dir := ws.Dir(ref.Contest, ref.Index)
	if ref.Path != filepath.Join(dir, "main."+lang.Ext) {
		return errors.New("expected main." + lang.Ext + " under the problem directory")
	}
	if !practice.IsLesson(ref.Contest, ref.Index) && (ref.Contest < 1 || ref.Contest > 999999999 || (ref.Index != "cses" && !apiIndex.MatchString(ref.Index))) {
		return errors.New("invalid problem directory")
	}
	tests := filepath.Join(dir, "tests")
	paths := []string{filepath.Dir(dir), dir, ref.Path, tests, filepath.Join(dir, "checker."+lang.Ext), filepath.Join(ws.Root, "compile_flags.txt")}
	for _, path := range paths {
		info, err := os.Lstat(path)
		if errors.Is(err, os.ErrNotExist) && (create || path != ref.Path) {
			continue
		}
		if err != nil {
			return err
		}
		wantDir := path == dir || path == filepath.Dir(dir) || path == tests
		if info.Mode()&os.ModeSymlink != 0 || wantDir != info.IsDir() || (!wantDir && !info.Mode().IsRegular()) {
			return fmt.Errorf("not a regular workspace path: %s", path)
		}
	}
	entries, err := os.ReadDir(tests)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	for _, entry := range entries {
		if (strings.HasSuffix(entry.Name(), ".in") || strings.HasSuffix(entry.Name(), ".ans")) && !entry.Type().IsRegular() {
			return fmt.Errorf("not a regular test file: %s", entry.Name())
		}
	}
	return nil
}
