package main

import (
	"context"
	"os"
	"path/filepath"

	"github.com/moneytosms/verd/internal/big"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/store"
	"github.com/moneytosms/verd/internal/workspace"
)

// apiBigResult says how a solution copes with an input as large as the problem allows.
// The answer is not checked: only its time is known.
type apiBigResult struct {
	// fast, slow, or unclear: no such input could be made, or the program stopped on it.
	Status  string `json:"status"`
	Name    string `json:"name"`
	N       int    `json:"n"`
	Also    string `json:"also,omitempty"`
	TimeMS  int    `json:"time_ms"`
	LimitMS int    `json:"limit_ms"`
	// Debug is how much a slow program had written to stderr, when that alone may explain it.
	Debug int `json:"debug,omitempty"`
	// Small is the smallest input the problem allows, to try by hand; "" when verd is not sure.
	Small string `json:"small,omitempty"`
}

func apiBig(ctx context.Context, cfg config.Config, s *store.Store, args []string) (apiBigResult, error) {
	r := apiBigResult{Status: "unclear"}
	if len(args) != 1 {
		return r, usageError("expected one solution path")
	}
	ref, err := workspace.New(cfg.Workspace).Resolve(args[0], cfg.Lang)
	if err == nil {
		err = validateSolution(cfg, ref, false)
	}
	if err != nil {
		return r, problemError("workspace", err)
	}
	detail := detailFor(s, cf.New(cf.BaseURL))
	prep, err := prepareTest(ctx, cfg, config.CacheDir(), detail, modeFor(s), ref.Path)
	if err != nil {
		return r, problemError("test_setup", err)
	}
	d, err := detail(ctx, ref.Contest, ref.Index)
	if err != nil {
		return r, nil // the lesson has no page
	}
	var samples []string
	for _, x := range d.Samples {
		samples = append(samples, x.Input)
	}
	r.Small = big.Small(d.Statement, samples)
	inputs := big.Make(d.Statement, samples)
	if len(inputs) == 0 || d.TimeLimitMS <= 0 {
		return r, nil
	}
	dir, err := os.MkdirTemp("", "verd-big-*")
	if err != nil {
		return r, problemError("runner", err)
	}
	defer os.RemoveAll(dir)
	test := workspace.Test{Name: "big", In: filepath.Join(dir, "in"), Ans: filepath.Join(dir, "ans")}
	if err := os.WriteFile(test.Ans, nil, 0o600); err != nil {
		return r, problemError("runner", err)
	}
	spec := prep.spec
	spec.Tests, spec.Only, spec.Mode, spec.Checker, spec.MemoryMB = []workspace.Test{test}, nil, runner.None, nil, 0
	for _, in := range inputs {
		if err := os.WriteFile(test.In, []byte(in.Text), 0o600); err != nil {
			return r, problemError("runner", err)
		}
		for ev := range runner.Run(ctx, spec) {
			if ev.Kind != runner.TestFinished {
				continue
			}
			res := ev.Result
			// A crash says as much about the made-up input as about the program.
			if res.Verdict != runner.TLE && res.Verdict != runner.Unk {
				continue
			}
			if r.Status == "unclear" || res.TimeMS > r.TimeMS {
				r.Name, r.N, r.Also, r.TimeMS, r.LimitMS, r.Status = in.Name, in.N, in.Also, res.TimeMS, res.LimitMS, "fast"
			}
			if res.Verdict == runner.TLE {
				r.Status = "slow"
				if n := len(res.Stderr); n >= 10_000 {
					r.Debug = n
				}
				return r, nil
			}
		}
	}
	return r, ctx.Err()
}
