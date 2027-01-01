package main

import (
	"context"
	"errors"
	"os"
	"os/exec"
	"runtime"
	"time"

	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/session"
	"github.com/moneytosms/verd/internal/submit"
	"github.com/moneytosms/verd/internal/workspace"
)

// submission is the one the browser companion is making, for the page to poll.
type submission struct {
	text    string
	done    bool
	verdict string // Codeforces' own word, "OK" when accepted; empty without one
	stop    context.CancelFunc
}

// openPage and fetchStatus are replaced in tests.
var openPage = func(url string) error {
	opener := "xdg-open"
	if runtime.GOOS == "darwin" {
		opener = "/usr/bin/open"
	}
	cmd := exec.Command(opener, url)
	if err := cmd.Start(); err != nil {
		return err
	}
	go cmd.Wait()
	return nil
}

var fetchStatus = func(ctx context.Context, handle string, count int) ([]cf.Submission, error) {
	return cf.New(cf.BaseURL).UserStatus(ctx, handle, 1, count)
}

// autoMode reports whether Submit goes through the companion, and sets it when
// given on or off. It is the same submit_mode the terminal uses.
func (a *App) autoMode(args []string) payload {
	if len(args) > 1 || len(args) == 1 && args[0] != "on" && args[0] != "off" && args[0] != "direct" {
		return failure("arguments", "Expected on, off or direct.")
	}
	if len(args) == 1 {
		if !a.settings.TryLock() {
			return failure("busy", "Wait for the current operation to finish.")
		}
		mode := "browser"
		if args[0] == "on" {
			mode = "auto"
		} else if args[0] == "direct" {
			mode = "direct"
		}
		err := config.Set(configPath(), "submit_mode", mode)
		a.settings.Unlock()
		if err != nil {
			return failure("config", err.Error())
		}
	}
	cfg, err := config.Load(configPath())
	if err != nil {
		return failure("config", err.Error())
	}
	a.bridgeMu.Lock()
	paired := a.server != nil && a.server.Paired()
	a.bridgeMu.Unlock()
	return success(payload{"auto": cfg.SubmitMode == "auto", "paired": paired, "direct": cfg.SubmitMode == "direct"})
}

// autoSubmit hands a saved solution to the paired companion and follows it. The
// user has pressed Submit in verd; the caller holds settings.
func (a *App) autoSubmit(args []string) payload {
	if len(args) != 2 {
		return failure("arguments", "Expected a solution and its problem URL.")
	}
	path := args[0]
	p, err := bridge.ParseURL(args[1])
	if err != nil {
		return failure("arguments", err.Error())
	}
	if !a.authorized(path) {
		return blockedFile()
	}
	cfg, err := config.Load(configPath())
	if err != nil {
		return failure("config", err.Error())
	}
	if cfg.SubmitMode == "direct" {
		return a.directSubmit(path, args[1])
	}
	if cfg.SubmitMode != "auto" {
		return failure("mode", "Auto submit is off.")
	}
	ref, err := workspace.New(cfg.Workspace).Resolve(path, cfg.Lang)
	if err != nil || ref.Contest != p.ContestID || ref.Index != p.Index {
		return failure("arguments", "That file is not a solution to this problem.")
	}
	lang := cfg.Lang[ref.Lang]
	if p.Source() == cf.SourceCF && lang.CFCompilerID <= 0 {
		return failure("language", "Codeforces needs a compiler ID for "+ref.Lang+". Set cf_compiler_id for it, or copy your code instead.")
	}
	source, err := os.ReadFile(path)
	if err != nil {
		return failure("source", err.Error())
	}
	page, err := judgePage(args[1])
	if err != nil {
		return failure("arguments", err.Error())
	}
	// Without a handle there is no verdict to follow, but it can still be sent.
	var tracker submit.Tracker
	var base int64
	follow := p.Source() == cf.SourceCF && cfg.Handle != ""
	if follow {
		tracker.Fetch = func(ctx context.Context, count int) ([]cf.Submission, error) {
			return fetchStatus(ctx, cfg.Handle, count)
		}
		ctx, cancel := context.WithTimeout(a.ctx, 30*time.Second)
		base, err = tracker.Baseline(ctx, p.ContestID, p.Index)
		cancel()
		if err != nil {
			if errors.Is(err, cf.ErrNetwork) {
				return failure("offline", "Codeforces cannot be reached. Check your connection.")
			}
			return failure("judge", err.Error())
		}
	}
	told := make(chan string, 1)
	a.bridgeMu.Lock()
	var taken <-chan struct{}
	if a.server != nil {
		taken = a.server.Offer(bridge.Handoff{Problem: p, Compiler: lang.CFCompilerID, Ext: lang.Ext, Source: source, Auto: true, Verdict: func(v string) { told <- v }})
	}
	a.bridgeMu.Unlock()
	if taken == nil {
		return failure("pairing", "Connect the browser extension first, in Help.")
	}
	if err := openPage(page); err != nil {
		return failure("browser", err.Error())
	}
	ctx, cancel := context.WithCancel(a.ctx)
	now := &submission{text: "Your browser is opening the submit page.", stop: cancel}
	a.follow(now)
	var raw <-chan submit.Update
	if follow {
		raw = tracker.Track(ctx, p.ContestID, p.Index, base)
	} else if p.Source() == cf.SourceCSES {
		raw = submit.BrowserVerdict(ctx, told, taken, 5*time.Minute, func() error {
			a.settings.RLock()
			defer a.settings.RUnlock()
			if r := a.run("mark", []string{session.ID(p), "solved"}); r["ok"] != true {
				return errors.New("mark it on the problem page")
			}
			return nil
		})
	}
	updates := submit.WithCompanion(ctx, raw, taken, 20*time.Second)
	go func() {
		defer cancel()
		for u := range updates {
			a.mu.Lock()
			now.text = u.Text
			if u.Final {
				now.verdict = u.Submission.Verdict
			}
			a.mu.Unlock()
		}
		a.mu.Lock()
		now.done = true
		a.mu.Unlock()
	}()
	return success(payload{"url": page})
}

func (a *App) submitStatus() payload {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.sub == nil {
		return failure("arguments", "Nothing has been submitted.")
	}
	return success(payload{"text": a.sub.text, "done": a.sub.done, "verdict": a.sub.verdict})
}
