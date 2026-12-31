package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"os/signal"
	"path/filepath"
	"slices"
	"strings"
	"time"
	"unicode"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/practice"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/workspace"
)

func quotePracticePath(path string) string {
	return "'" + strings.ReplaceAll(renderText(path), "'", "'\"'\"'") + "'"
}

func practiceID(ref workspace.Ref) string {
	if ref.Index == "cses" {
		return fmt.Sprintf("cses:%d", ref.Contest)
	}
	return ref.Code()
}

func enqueueReview(j *practice.Journal, ws workspace.Workspace, ref workspace.Ref, note string, now time.Time) error {
	st, err := os.Stat(ref.Path)
	if errors.Is(err, os.ErrNotExist) {
		return errors.New("create the solution before adding a review")
	}
	if err != nil {
		return err
	}
	if !st.Mode().IsRegular() {
		return errors.New("choose a solution file")
	}
	return j.Add(ws.Root, ref.Path, practiceID(ref), note, now)
}

// runPractice exposes the same versioned envelope as the editor-facing API.
// A completed replay with a non-AC verdict is a result (exit 1), not a usage error.
func runPractice(out io.Writer, path string, args []string) error {
	asJSON := slices.Contains(args, "--json")
	args = slices.DeleteFunc(slices.Clone(args), func(arg string) bool { return arg == "--json" })
	cfg, err := loadConfig(path)
	var result any
	if err == nil {
		text := out
		if asJSON {
			text = io.Discard
		}
		result, err = practiceCommand(text, cfg, args)
	}
	if asJSON {
		response := map[string]any{"schema_version": 1, "ok": err == nil}
		if err != nil {
			response["error"] = map[string]string{"code": "practice_error", "message": err.Error()}
		} else {
			response["result"] = result
		}
		if e := json.NewEncoder(out).Encode(response); e != nil {
			return e
		}
		if err != nil {
			return &exitError{2, ""}
		}
	}
	if err != nil {
		return &exitError{2, err.Error()}
	}
	if r, ok := result.(replayResult); ok && r.Verdict != runner.AC {
		return &exitError{1, ""}
	}
	return nil
}

// renderText prevents control sequences in a failed program's output or a note
// from altering the terminal. The journal keeps the original unmodified bytes.
func renderText(s string) string {
	return strings.Map(func(r rune) rune {
		if unicode.IsControl(r) && r != '\n' && r != '\t' {
			return '�'
		}
		return r
	}, s)
}

func practiceCommand(out io.Writer, cfg config.Config, args []string) (any, error) {
	if len(args) == 0 {
		return nil, errors.New("usage: verd learn | redo | replay")
	}
	if args[0] == "learn" {
		lang := ""
		if len(args) == 3 && args[1] == "--lang" {
			lang = args[2]
		} else if len(args) != 1 {
			return nil, errors.New("usage: verd learn [--lang LANG] [--json]")
		}
		l, err := practice.Start(cfg, lang)
		if err != nil {
			return nil, err
		}
		fmt.Fprintf(out, "%s · offline\n%s\n\n", l.Name, l.Statement)
		if !l.Created {
			fmt.Fprintln(out, "Resuming your file. Your edits are intact.")
		}
		fmt.Fprintf(out, "1. Run the samples: verd test %s -v\n2. Edit %s and test again. Aim for 3/3 AC.\n3. Recheck the earlier failure: verd replay run %s\n", quotePracticePath(l.Path), renderText(l.Path), quotePracticePath(l.Path))
		return l, nil
	}
	ws := workspace.New(cfg.Workspace)
	op := "list"
	if len(args) > 1 {
		op = args[1]
	}
	if op == "export" && args[0] == "redo" {
		if len(args) != 3 {
			return nil, errors.New("usage: verd redo export FILE [--json]")
		}
		j, err := openJournal()
		if err != nil {
			return nil, err
		}
		defer j.Close()
		dest, err := filepath.Abs(args[2])
		if err != nil {
			return nil, err
		}
		if err := j.Export(ws.Root, dest, time.Now()); err != nil {
			return nil, err
		}
		fmt.Fprintf(out, "Saved reviews and replay cases to %s. This file may contain private test data.\n", renderText(dest))
		return map[string]string{"path": dest}, nil
	}
	var ref workspace.Ref
	var err error
	if op == "list" {
		if len(args) > 2 {
			return nil, fmt.Errorf("usage: verd %s list [--json]", args[0])
		}
	} else {
		if len(args) < 3 || (len(args) > 3 && !(args[0] == "redo" && op == "add")) {
			return nil, fmt.Errorf("usage: verd %s %s FILE", args[0], op)
		}
		ref, err = ws.Resolve(args[2], cfg.Lang)
		if err != nil {
			return nil, err
		}
	}
	j, err := openJournal()
	if err != nil {
		return nil, err
	}
	defer j.Close()
	switch args[0] {
	case "redo":
		now := time.Now()
		switch op {
		case "list":
		case "add":
			err = enqueueReview(j, ws, ref, strings.Join(args[3:], " "), now)
		case "done":
			err = j.Done(ref.Path)
		case "later":
			err = j.Later(ref.Path, now)
		default:
			return nil, errors.New("usage: verd redo [list|add FILE [NOTE]|later FILE|done FILE]")
		}
		if err != nil {
			return nil, err
		}
		items, err := j.Queue(ws.Root)
		if err != nil {
			return nil, err
		}
		if len(items) == 0 {
			fmt.Fprintln(out, "No reviews scheduled. Add one with verd redo add FILE [NOTE].")
		}
		for _, r := range items {
			due := "due now"
			if r.Due > now.Unix() {
				due = time.Unix(r.Due, 0).Format("Jan 02 15:04")
			}
			fmt.Fprintf(out, "%-13s  %s  %s  %s\n", due, renderText(r.ID), renderText(r.Path), renderText(r.Note))
		}
		return map[string]any{"items": items}, nil
	case "replay":
		switch op {
		case "list", "forget":
			if op == "forget" {
				if err := j.Forget(ref.Path); err != nil {
					return nil, err
				}
			}
			items, err := j.Recent(ws.Root)
			if err != nil {
				return nil, err
			}
			if len(items) == 0 {
				fmt.Fprintln(out, "No saved failures. Run verd test FILE or verd stress FILE first.")
			}
			for _, s := range items {
				fmt.Fprintf(out, "%s  %s  %s  %s\n", renderText(s.ID), renderText(s.Verdict), renderText(s.Name), renderText(s.Path))
			}
			return map[string]any{"items": items}, nil
		case "show", "run":
			f, err := j.Load(ref.Path)
			if err != nil {
				return nil, err
			}
			if op == "show" {
				fmt.Fprintf(out, "%s  %s  %s  revision %.12s\n", renderText(f.ID), renderText(f.Name), renderText(f.Verdict), f.Revision)
				if f.Seed > 0 {
					fmt.Fprintf(out, "seed %d", f.Seed)
					if f.LastSeed > f.Seed {
						fmt.Fprintf(out, " to %d", f.LastSeed)
					}
					fmt.Fprintln(out)
				}
				fmt.Fprintf(out, "input:\n%s\nexpected:\n%s\nactual:\n%s\nstderr:\n%s\n", renderText(f.Input), renderText(f.Expected), renderText(f.Actual), renderText(f.Stderr))
				if f.Truncated {
					fmt.Fprintln(out, "Output preview truncated. Input and expected output are intact.")
				}
				hint := runner.Explain(runner.Result{Verdict: f.Verdict, Stderr: f.Stderr}).Hint
				return struct {
					practice.Failure
					Hint string `json:"hint"`
				}{f, hint}, nil
			}
			// A review item is not permission to run an arbitrary saved file.
			realRoot, err := filepath.EvalSymlinks(ws.Root)
			if err != nil {
				return nil, err
			}
			real, err := filepath.EvalSymlinks(ref.Path)
			if err != nil {
				return nil, err
			}
			rel, err := filepath.Rel(realRoot, real)
			if err != nil || !filepath.IsLocal(rel) {
				return nil, errors.New("replay requires a file inside this workspace")
			}
			ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt)
			defer cancel()
			r, err := replayCase(ctx, cfg, ref, f)
			if err != nil {
				return nil, err
			}
			fmt.Fprintf(out, "%s  %.12s → %.12s  %s → %s\n", renderText(f.Name), f.Revision, r.Revision, renderText(f.Verdict), r.Verdict)
			if r.Truncated {
				fmt.Fprintln(out, "Output preview truncated.")
			}
			if r.Verdict == runner.Unk {
				fmt.Fprintln(out, "No reference output was available. Check the output below.")
			}
			if r.Actual != "" {
				fmt.Fprintln(out, renderText(r.Actual))
			}
			if r.Stderr != "" {
				fmt.Fprintln(out, renderText(r.Stderr))
			}
			return r, nil
		}
	}
	return nil, errors.New("usage: verd replay [list|show FILE|run FILE|forget FILE]")
}
