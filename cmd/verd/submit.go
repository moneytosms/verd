package main

import (
	"bytes"
	"context"
	"encoding/base64"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"

	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/creds"
	"github.com/moneytosms/verd/internal/store"
	"github.com/moneytosms/verd/internal/submit"
	"github.com/moneytosms/verd/internal/submit/chrome"
	"github.com/moneytosms/verd/internal/workspace"
)

// submitter holds what a submit flow needs; fields are injectable for tests.
type submitter struct {
	companion    *bridge.Server
	settingsPath string // re-read compact and remember settings for a live TUI
	judge        func(context.Context, string, bool) (<-chan int, error)
	cfg          config.Config
	client       *cf.Client
	store        *store.Store
	env          submit.Env
	run          func(argv []string, stdin []byte) error // copy tool / opener
	interval     time.Duration
	timeout      time.Duration
	verdictWait  time.Duration // how long the browser gets to report a CSES result
	patience     time.Duration // how long the companion gets before its absence is mentioned
	// direct posts the Solution with the saved session; any error means "use the browser instead".
	direct func(ctx context.Context, contest int, index string, compilerID int, src []byte) error
}

func credStore() creds.Store {
	return creds.Store{File: filepath.Join(config.Dir(), "credentials.json")}
}

// directSubmit is the real direct path: saved session over a Chrome TLS client.
func directSubmit(ctx context.Context, contest int, index string, compilerID int, src []byte) error {
	c, err := credStore().Load()
	if err != nil {
		return err
	}
	doer, err := chrome.NewDoer()
	if err != nil {
		return err
	}
	return submit.Direct{Doer: doer, Cookie: c.Cookie, UserAgent: c.UserAgent}.Submit(ctx, contest, index, compilerID, src)
}

func newSubmitter(cfg config.Config, client *cf.Client, s *store.Store) *submitter {
	return &submitter{
		cfg: cfg, client: client, store: s, direct: directSubmit,
		judge: startJudge, patience: 20 * time.Second, verdictWait: 5 * time.Minute,
		env: submit.Env{GOOS: runtime.GOOS, Getenv: os.Getenv, LookPath: exec.LookPath, Browser: cfg.Browser},
		run: func(argv []string, stdin []byte) error {
			cmd := exec.Command(argv[0], argv[1:]...)
			if stdin != nil {
				cmd.Stdin = bytes.NewReader(stdin)
				return cmd.Run()
			}
			return cmd.Start() // openers (xdg-open etc.) may outlive us; do not wait
		},
	}
}

// Started is a submit in progress: the Solution text (for an OSC 52 copy by the caller),
// non-fatal notes (copy/open problems), and the live updates.
type Started struct {
	Problem cf.Problem
	Text    string
	Notes   []string
	Status  string // overrides the modal's status line (sources with no Verdict feed)
	Direct  bool   // sent straight to Codeforces; nothing was copied or opened
	Updates <-chan submit.Update
}

// begin hands the Solution to the user's browser and starts tracking the Submission.
// Offline is detected first (before anything is copied or opened). Every update's Submission is
// upserted into the store.
func (s *submitter) begin(ctx context.Context, p cf.Problem, lang string) (*Started, error) {
	if p.ContestID <= 0 {
		return nil, errors.New("local practice has no remote judge; run verd test instead")
	}
	ref, err := solutionRef(s.cfg, p, lang)
	if err != nil {
		return nil, err
	}
	src, err := os.ReadFile(ref.Path)
	if err != nil {
		return nil, fmt.Errorf("no Solution at %s", ref.Path)
	}
	prefs, err := s.windowPreferences()
	if err != nil {
		return nil, fmt.Errorf("judge settings: %w", err)
	}
	if prefs.compact() && !judgeURL.MatchString(submitURL(p)) {
		return nil, errors.New("unsupported compact judge URL")
	}
	if p.Source() != cf.SourceCF {
		// No Verdict feed without a login: hand the Solution over, and the user marks it solved (m).
		st := &Started{Problem: p, Text: string(src)}
		told := make(chan string, 1)
		taken := s.offer(st, lang, src, prefs, func(v string) { told <- v })
		exit := s.manualHandoff(ctx, st, src, prefs)
		st.Status = "copied: submit it on " + cf.SourceName(p.Source()) + ", then press m on the Problem to mark it solved"
		if taken != nil {
			st.Status = "waiting for your browser to submit it..."
			raw := submit.BrowserVerdict(ctx, told, taken, s.verdictWait, func() error { return s.store.SetMark(p.ContestID, p.Index, true) })
			return s.companionUpdates(ctx, st, raw, taken), nil
		}
		st.Notes = append(st.Notes, "verd cannot see the verdict here")
		if exit != nil {
			return s.judgeUpdates(ctx, st, nil, exit), nil
		}
		done := make(chan submit.Update)
		close(done)
		st.Updates = done
		return st, nil
	}
	tr := submit.Tracker{Interval: s.interval, Timeout: s.timeout, Fetch: func(ctx context.Context, count int) ([]cf.Submission, error) {
		return s.client.UserStatus(ctx, s.cfg.Handle, 1, count)
	}}
	base, err := tr.Baseline(ctx, p.ContestID, p.Index)
	if err != nil {
		if errors.Is(err, cf.ErrNetwork) {
			return nil, errors.New("offline: submitting needs a connection to Codeforces")
		}
		return nil, err
	}
	st := &Started{Problem: p, Text: string(src)}
	// The manual route owns its fallback. Never retry it through a
	// different submission mode, including when the helper is unavailable.
	if prefs.compact() || (s.cfg.SubmitMode == "direct" && prefs.Mode != "direct") {
		exit := s.manualHandoff(ctx, st, src, prefs)
		s.track(ctx, st, tr, base)
		return s.judgeUpdates(ctx, st, st.Updates, exit), nil
	}
	sent := false
	if s.cfg.SubmitMode == "direct" && s.cfg.Lang[lang].CFCompilerID <= 0 {
		st.Notes = append(st.Notes, "no Codeforces compiler ID for "+lang+", using the browser")
	} else if s.cfg.SubmitMode == "direct" {
		if err := s.direct(ctx, p.ContestID, p.Index, s.cfg.Lang[lang].CFCompilerID, src); err != nil {
			st.Notes = append(st.Notes, "direct submit failed, using the browser: "+err.Error())
		} else {
			sent, st.Direct = true, true
			st.Notes = append(st.Notes, "submitted directly")
		}
	}
	if sent {
		return s.track(ctx, st, tr, base), nil
	}
	taken := s.offer(st, lang, src, prefs, nil)
	s.manualHandoff(ctx, st, src, prefs)
	s.track(ctx, st, tr, base)
	return s.companionUpdates(ctx, st, st.Updates, taken), nil
}

// offer hands the Solution to the browser companion. It returns nil unless the
// companion was asked to press Submit. Both the startup setting and the saved one
// must say so, so switching it off applies at once.
func (s *submitter) offer(st *Started, lang string, src []byte, prefs judgePreferences, verdict func(string)) <-chan struct{} {
	auto := s.cfg.SubmitMode == "auto" && prefs.Mode == "auto" && !prefs.compact()
	l := s.cfg.Lang[lang]
	var taken <-chan struct{}
	if s.companion != nil && !prefs.compact() {
		taken = s.companion.Offer(bridge.Handoff{Problem: st.Problem, Compiler: l.CFCompilerID, Ext: l.Ext, Source: src, Auto: auto, Verdict: verdict})
	}
	switch {
	case !auto:
		return nil
	case taken != nil:
		st.Notes = append(st.Notes, "your browser submits this one")
	case s.companion == nil || !s.companion.Paired():
		st.Notes = append(st.Notes, "auto submit is not connected: pair your browser (verd pair, or Settings > Pair browser)")
	case st.Problem.Source() == cf.SourceCF && l.CFCompilerID <= 0:
		st.Notes = append(st.Notes, "auto submit needs a Codeforces compiler ID: verd lang edit "+lang+" --cf-compiler-id ID")
	default:
		st.Notes = append(st.Notes, "auto submit could not use this file")
	}
	return taken
}

// companionUpdates adds what the companion did to the Verdict stream.
func (s *submitter) companionUpdates(ctx context.Context, st *Started, raw <-chan submit.Update, taken <-chan struct{}) *Started {
	st.Updates = submit.WithCompanion(ctx, raw, taken, s.patience)
	return st
}

// track follows the new Submission, upserting each update into the store.
func (s *submitter) track(ctx context.Context, st *Started, tr submit.Tracker, base int64) *Started {
	p := st.Problem
	raw := tr.Track(ctx, p.ContestID, p.Index, base)
	out := make(chan submit.Update, 4)
	go func() {
		defer close(out)
		for u := range raw {
			if u.Submission.ID != 0 {
				s.store.SaveSubmissions([]cf.Submission{u.Submission})
			}
			select {
			case out <- u:
			case <-ctx.Done():
				return
			}
		}
	}()
	st.Updates = out
	return st
}

// osc52 is the clipboard escape sequence; it works over tmux/ssh where terminals allow it.
func osc52(text string) string {
	return "\x1b]52;c;" + base64.StdEncoding.EncodeToString([]byte(text)) + "\a"
}

// printSubmit runs a submit headless: notes, then each status until the final one.
// Exit 0 only if the Submission was Accepted.
func printSubmit(out io.Writer, st *Started) error {
	for _, n := range st.Notes {
		fmt.Fprintln(out, n)
	}
	var final submit.Update
	for u := range st.Updates {
		fmt.Fprintln(out, u.Text)
		if u.Final {
			final = u
		}
	}
	switch {
	case final.Err != nil:
		return &exitError{1, ""}
	case final.Submission.Verdict == "OK" && final.Submission.ID == 0: // read off CSES's page
		return nil
	case final.Submission.Verdict == "OK":
		fmt.Fprintf(out, "%d ms  %.1f MB\n", final.Submission.TimeMS, float64(final.Submission.MemoryBytes)/(1<<20))
		return nil
	case !final.Final:
		return &exitError{2, "tracking ended without a Verdict"}
	}
	return &exitError{1, ""}
}

func absSolutionProblem(cfg config.Config, path string) (cf.Problem, string, error) {
	ref, err := workspace.New(cfg.Workspace).Resolve(path, cfg.Lang)
	if err != nil {
		return cf.Problem{}, "", err
	}
	if ref.Contest <= 0 {
		return cf.Problem{}, "", errors.New("local practice has no remote judge; run verd test instead")
	}
	p := cf.Problem{ContestID: ref.Contest, Index: ref.Index}
	main, err := solutionRef(cfg, p, ref.Lang)
	if err != nil {
		return cf.Problem{}, "", err
	}
	if main.Path != ref.Path {
		return cf.Problem{}, "", fmt.Errorf("submit the main solution explicitly: %s", main.Path)
	}
	return p, ref.Lang, nil
}
