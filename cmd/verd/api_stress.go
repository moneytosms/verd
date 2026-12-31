package main

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/store"
	"github.com/moneytosms/verd/internal/stress"
	"github.com/moneytosms/verd/internal/workspace"
)

type apiHelper struct {
	Kind string `json:"kind"` // brute or gen
	Path string `json:"path"`
	// Untouched: still the text verd created it with.
	Untouched bool `json:"untouched"`
}
type apiHelpers struct {
	Files []apiHelper `json:"files"`
}
type apiStressResult struct {
	Kind       string `json:"kind"`
	Iterations int    `json:"iterations"`
	TimeMS     int64  `json:"time_ms"`
	Seed       int    `json:"seed"`
	Input      string `json:"input"`
	Expected   string `json:"expected"`
	Actual     string `json:"actual"`
	Detail     string `json:"detail"`
	Truncated  bool   `json:"truncated"`
}

const stressTime = 20 * time.Second

// verd api stress files PATH creates the two helpers if missing; run PATH hunts for a failing input,
// among larger ones with --large.
func apiStress(ctx context.Context, cfg config.Config, s *store.Store, args []string) (any, error) {
	large := len(args) == 3 && args[0] == "run" && args[2] == "--large"
	if len(args) != 2 && !large || args[0] != "files" && args[0] != "run" {
		return nil, usageError("expected files PATH or run PATH [--large]")
	}
	ref, err := workspace.New(cfg.Workspace).Resolve(args[1], cfg.Lang)
	if err == nil {
		err = validateSolution(cfg, ref, false)
	}
	if err == nil {
		err = regularHelpers(ref)
	}
	if err != nil {
		return nil, problemError("workspace", err)
	}
	_, spec, err := prepareStress(ctx, cfg, config.CacheDir(), detailFor(s, cf.New(cf.BaseURL)), modeFor(s), ref.Path, 0, stressTime, 0, 0, 0)
	if err != nil {
		return nil, problemError("stress", err)
	}
	if large {
		spec.Scale = 20
	}
	files := apiHelpers{}
	for _, h := range []struct{ kind, path string }{{"brute", spec.Brute.Path}, {"gen", spec.Gen.Path}} {
		starter, _ := workspace.LoadKindTemplate(cfg.TemplatesPath(), h.kind+".", ref.Lang, cfg.Lang[ref.Lang])
		now, err := os.ReadFile(h.path)
		if err != nil {
			return nil, problemError("workspace", err)
		}
		files.Files = append(files.Files, apiHelper{h.kind, h.path, strings.TrimSpace(string(now)) == strings.TrimSpace(starter)})
	}
	if args[0] == "files" {
		return files, nil
	}
	if files.Files[0].Untouched {
		return nil, problemError("helper", errors.New("Write the slow answer in "+filepath.Base(files.Files[0].Path)+" first. It is what your solution is compared with."))
	}
	start := time.Now()
	var r stress.Result
	for e := range recordedStress(ctx, cfg, spec) {
		if e.Done {
			r = e.Result
		}
	}
	if r.Kind == stress.Cancelled {
		return nil, problemError("cancelled", errors.New("Stress test stopped."))
	}
	out := apiStressResult{Kind: r.Kind, Iterations: r.Iterations, TimeMS: time.Since(start).Milliseconds(), Seed: r.Seed}
	for _, f := range []struct {
		to   *string
		text string
	}{{&out.Input, r.Input}, {&out.Expected, r.Want}, {&out.Actual, r.Got}, {&out.Detail, r.Err}} {
		const most = 64 << 10
		*f.to = strings.ToValidUTF8(f.text[:min(len(f.text), most)], "")
		out.Truncated = out.Truncated || len(f.text) > most
	}
	return out, nil
}

// A helper is compiled and run, so it must be a plain file of this problem's folder.
func regularHelpers(ref workspace.Ref) error {
	for _, kind := range []string{"gen", "brute", "validator"} {
		path := filepath.Join(filepath.Dir(ref.Path), kind+filepath.Ext(ref.Path))
		info, err := os.Lstat(path)
		if errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err != nil {
			return err
		}
		if !info.Mode().IsRegular() {
			return errors.New("not a regular workspace file: " + path)
		}
	}
	return nil
}
