package main

import (
	"context"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"time"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/practice"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/stress"
	"github.com/moneytosms/verd/internal/workspace"
)

func openJournal() (*practice.Journal, error) {
	return practice.Open(filepath.Join(config.DataDir(), "practice"))
}

func revision(path string) (string, error) {
	digest, ok := runner.SourceDigest(path)
	if !ok {
		return "", fmt.Errorf("cannot read solution %s", path)
	}
	return hex.EncodeToString(digest), nil
}

// The journal is supplemental: a disk error must not change a verdict or
// prevent testing. Hash only the user's source, never store the source itself.
func recorder(cfg config.Config, path string) func(practice.Failure) {
	if os.Getenv("VERD_NO_REPLAY") == "1" {
		return nil
	}
	ws := workspace.New(cfg.Workspace)
	ref, err := ws.Resolve(path, cfg.Lang)
	if err != nil {
		return nil
	}
	start, err := revision(path)
	if err != nil {
		return nil
	}
	return func(f practice.Failure) {
		if now, err := revision(path); err != nil || now != start {
			return
		}
		f.Revision, f.Path, f.ID, f.Timestamp = start, ref.Path, practiceID(ref), time.Now().Unix()
		j, err := openJournal()
		if err != nil {
			return
		}
		defer j.Close()
		_ = j.Save(ws.Root, f)
	}
}

func runRecorded(ctx context.Context, cfg config.Config, spec runner.Spec) <-chan runner.Event {
	if save := recorder(cfg, spec.Solution); save != nil {
		spec.OnFailure = func(r runner.Result, in io.Reader) {
			// Code Python cannot read fails on any input; no input broke it.
			if runner.Unread(r.Stderr) {
				return
			}
			data, err := io.ReadAll(io.LimitReader(in, practice.MaxCase+1))
			if err != nil || len(data) > practice.MaxCase {
				return
			}
			save(practice.Failure{Summary: practice.Summary{Name: r.Name, Verdict: r.Verdict},
				Input: string(data), Expected: r.Expected, Actual: r.Output, Stderr: r.Stderr, Mode: spec.Mode,
				Epsilon: spec.FloatEps, TimeMS: r.LimitMS, MemoryMB: r.LimitMB, Checker: len(spec.Checker) > 0})
		}
	}
	return runner.Run(ctx, spec)
}

func recordedStress(ctx context.Context, cfg config.Config, spec stress.Spec) <-chan stress.Event {
	if save := recorder(cfg, spec.Solution.Path); save != nil {
		spec.OnFailure = func(r stress.Result) {
			mode := spec.Mode
			if r.Kind != stress.Mismatch {
				mode = runner.None
			} // no reference output when the solution crashed
			limit := spec.TimeLimitMS
			if limit <= 0 {
				limit = 10000
			}
			if r.LastSeed > r.Seed {
				limit *= r.LastSeed - r.Seed + 1
			}
			save(practice.Failure{Summary: practice.Summary{Name: "stress", Verdict: r.Kind, Seed: r.Seed, LastSeed: r.LastSeed},
				Input: r.Input, Expected: r.Want, Actual: r.Got, Stderr: r.Err, Mode: mode, Epsilon: spec.FloatEps, TimeMS: limit})
		}
	}
	return stress.Run(ctx, spec)
}

type replayResult struct {
	Verdict   string `json:"verdict"`
	Actual    string `json:"actual"`
	Stderr    string `json:"stderr"`
	Revision  string `json:"revision"`
	Truncated bool   `json:"truncated"`
}

// replayCase deliberately does not re-run a generator, fetch a statement,
// materialize samples, save a score or replace the original failure. Resolve
// executables from the explicit user-selected path, not stored JSON/argv.
func replayCase(ctx context.Context, cfg config.Config, ref workspace.Ref, f practice.Failure) (replayResult, error) {
	var out replayResult
	if f.Path != ref.Path {
		return out, errors.New("failure does not belong to this solution")
	}
	rev, err := revision(ref.Path)
	if err != nil {
		return out, err
	}
	dir, err := os.MkdirTemp("", "verd-replay-")
	if err != nil {
		return out, err
	}
	defer os.RemoveAll(dir)
	t := workspace.Test{Name: f.Name, In: filepath.Join(dir, "case.in"), Ans: filepath.Join(dir, "case.ans")}
	if err := os.WriteFile(t.In, []byte(f.Input), 0600); err != nil {
		return out, err
	}
	if err := os.WriteFile(t.Ans, []byte(f.Expected), 0600); err != nil {
		return out, err
	}
	lang := cfg.Lang[ref.Lang]
	spec := runner.Spec{Solution: ref.Path, Lang: lang, CacheDir: filepath.Join(config.CacheDir(), "build"),
		Tests: []workspace.Test{t}, TimeLimitMS: f.TimeMS, MemoryMB: f.MemoryMB, Mode: f.Mode, FloatEps: f.Epsilon}
	if f.Checker {
		checker := filepath.Join(filepath.Dir(ref.Path), "checker."+lang.Ext)
		spec.Checker, _, err = runner.Build(ctx, lang, checker, spec.CacheDir)
		if err != nil {
			return out, fmt.Errorf("original case used a custom checker: %w", err)
		}
	}
	out.Revision = rev
	for ev := range runner.Run(ctx, spec) {
		switch ev.Kind {
		case runner.CompileFinished:
			out.Stderr = ev.Err
		case runner.TestFinished:
			out.Actual, out.Stderr = ev.Result.Output, ev.Result.Stderr
		case runner.Done:
			out.Verdict = ev.Verdict
		}
	}
	if ctx.Err() != nil {
		return out, ctx.Err()
	}
	if out.Verdict == "" {
		return out, errors.New("replay ended before verdict")
	}
	const preview = 64 << 10
	if len(out.Actual) > preview || len(out.Stderr) > preview {
		out.Truncated = true
		out.Actual = out.Actual[:min(len(out.Actual), preview)]
		out.Stderr = out.Stderr[:min(len(out.Stderr), preview)]
	}
	return out, nil
}
