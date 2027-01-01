package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/stats"
	"github.com/moneytosms/verd/internal/workspace"
)

// API commands write exactly one envelope. A completed run with a non-AC
// verdict is a result (exit 1), not an infrastructure failure (exit 2).
type apiResponse struct {
	Version int       `json:"schema_version"`
	OK      bool      `json:"ok"`
	Result  any       `json:"result,omitempty"`
	Error   *apiError `json:"error,omitempty"`
}

type apiError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

func (e *apiError) Error() string { return e.Message }

func problemError(code string, err error) error { return &apiError{code, err.Error()} }
func usageError(msg string) error               { return &apiError{"invalid_arguments", msg} }

func runAPI(out io.Writer, path string, args []string) error {
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	result, err := dispatchAPI(ctx, path, args)
	response := apiResponse{Version: 1, OK: true, Result: result}
	exit := 0
	if err != nil {
		response.OK = false
		response.Result = nil
		if !errors.As(err, &response.Error) {
			response.Error = &apiError{"internal", err.Error()}
		}
		if ctx.Err() != nil {
			response.Error = &apiError{"cancelled", "request cancelled"}
		}
		exit = 2
	} else {
		switch r := result.(type) {
		case apiHealth:
			if !r.Healthy {
				exit = 1
			}
		case apiTestResult:
			if r.Verdict != "AC" {
				exit = 1
			}
		}
	}
	if raw, ok := response.Result.(json.RawMessage); ok {
		// Already compact JSON: don't make the encoder scan a whole catalog again.
		_, err = fmt.Fprintf(out, `{"schema_version":1,"ok":true,"result":%s}`+"\n", raw)
	} else {
		err = json.NewEncoder(out).Encode(response)
	}
	if err != nil {
		return &exitError{2, err.Error()}
	}
	if exit != 0 {
		return &exitError{exit, ""}
	}
	return nil
}

func dispatchAPI(ctx context.Context, path string, args []string) (any, error) {
	if len(args) == 0 {
		return nil, usageError("expected list, catalog, contests, contest, round, problem, edit, read, save, test, cases, stress, snippets, mark, stats, insights, account, sync or doctor")
	}
	action, rest := args[0], args[1:]
	if action == "doctor" {
		if len(rest) != 0 {
			return nil, usageError("doctor takes no arguments")
		}
		return apiDoctor(path, DefaultChecks()), nil
	}
	cfg, err := loadConfig(path)
	if err != nil {
		return nil, problemError("config", err)
	}
	if action == "read" || action == "save" {
		return apiSource(cfg, action, rest, os.Stdin)
	}
	if action == "account" {
		return apiAccount(path, rest)
	}
	if action == "snippets" {
		return apiSnippets(cfg, rest)
	}
	s, err := openStore()
	if err != nil {
		return nil, problemError("store", err)
	}
	defer s.Close()
	sess := contests{cfg, s, apiClient(), time.Now}
	hide, err := hidden(s)
	if err != nil {
		return nil, problemError("store", err)
	}
	switch action {
	case "contests":
		return sess.list(ctx, rest)
	case "contest", "round":
		return sess.action(ctx, action, rest)
	case "stats":
		if len(rest) != 0 {
			return nil, usageError("stats takes no arguments")
		}
		return stats.Snapshot(ctx, s, cfg.Handle)
	case "catalog":
		if len(rest) != 0 {
			return nil, usageError("catalog takes no arguments")
		}
		return apiCatalog(ctx, s, hide)
	case "insights":
		if len(rest) != 0 {
			return nil, usageError("insights takes no arguments")
		}
		return apiInsights(cfg, s, time.Now())
	case "cases":
		return apiCaseAction(cfg, s, rest, os.Stdin)
	case "stress":
		return apiStress(ctx, cfg, s, rest)
	case "big":
		return apiBig(ctx, cfg, s, rest)
	case "template":
		return apiTemplate(cfg, rest)
	case "editorial":
		if p, err := parseTarget(strings.Join(rest, " ")); err == nil && hide.contest(p) {
			return nil, contestError("the editorial is hidden until the contest session ends")
		}
		return apiEditorialFor(ctx, cfg, s, cf.New(cf.BaseURL), rest)
	case "mark":
		return apiMark(ctx, s, rest)
	case "sync":
		return apiSync(ctx, cfg, s, rest)
	case "list":
		return apiList(ctx, cfg, s, hide, rest)
	case "problem", "edit":
		return apiTarget(ctx, cfg, s, hide, action, rest)
	case "test":
		if len(rest) != 1 {
			return nil, usageError("expected one solution path")
		}
		return apiTest(ctx, cfg, s, rest[0])
	}
	return nil, usageError(fmt.Sprintf("unknown action %q", action))
}

type apiHealth struct {
	Healthy   bool       `json:"healthy"`
	Workspace string     `json:"workspace"`
	Handle    string     `json:"handle"`
	Lang      string     `json:"lang"`
	Languages []string   `json:"languages"`
	Checks    []apiCheck `json:"checks"`
}
type apiCheck struct {
	Level  string `json:"level"`
	Name   string `json:"name"`
	Detail string `json:"detail"`
}

func apiDoctor(path string, c Checks) apiHealth {
	cfg, results := doctorChecks(path, c)
	r := apiHealth{Healthy: true, Handle: cfg.Handle, Lang: cfg.CLIDefaultLang(), Languages: langKeys(cfg)}
	if cfg.Workspace != "" {
		r.Workspace = workspace.New(cfg.Workspace).Root
	}
	for _, v := range results {
		r.Checks = append(r.Checks, apiCheck{v.level, v.name, v.detail})
		if v.level == "fail" {
			r.Healthy = false
		}
	}
	return r
}
