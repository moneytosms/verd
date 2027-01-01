package main

import (
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"regexp"

	"github.com/moneytosms/verd/internal/bundle"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/submit"
	"github.com/pelletier/go-toml/v2"
)

// Empty except in packaged builds. Never resolve a judge helper via PATH.
var judgeSHA256 string

var judgeURL = regexp.MustCompile(`^https://(codeforces\.com/(contest|gym)/[1-9][0-9]{0,8}/submit/[A-Z][A-Z0-9]{0,7}|cses\.fi/problemset/submit/[1-9][0-9]{0,8}/)$`)

func submitURL(p cf.Problem) string {
	if p.Gym && p.Source() == cf.SourceCF {
		return fmt.Sprintf("%s/gym/%d/submit/%s", cf.BaseURL, p.ContestID, p.Index)
	}
	return submit.URL(p.ContestID, p.Index)
}

type judgePreferences struct {
	Window   string `toml:"submit_window"`
	Remember bool   `toml:"remember_submit_login"`
	Mode     string `toml:"submit_mode"`
}

func (p judgePreferences) compact() bool { return p.Window == "compact" }

// Re-read just the routing preferences for each TUI/IPC handoff. Never
// activate a new non-manual mode at runtime. Removing the file opts out of
// persistence and falls back to a manual browser, not stale startup settings.
func (s *submitter) windowPreferences() (judgePreferences, error) {
	if s.settingsPath == "" {
		return judgePreferences{Window: s.cfg.SubmitWindow, Remember: s.cfg.RememberSubmitLogin, Mode: s.cfg.SubmitMode}, nil
	}
	var prefs judgePreferences
	b, err := os.ReadFile(s.settingsPath)
	if errors.Is(err, os.ErrNotExist) {
		return prefs, nil
	}
	if err != nil {
		return prefs, err
	}
	if err := toml.Unmarshal(b, &prefs); err != nil {
		return prefs, err
	}
	if prefs.Window != "" && prefs.Window != "browser" && !prefs.compact() {
		return prefs, errors.New("invalid submit_window setting")
	}
	return prefs, nil
}

func startJudge(ctx context.Context, url string, remember bool) (<-chan int, error) {
	if judgeSHA256 == "" {
		return nil, errors.New("judge window not bundled")
	}
	exe, err := os.Executable()
	if err != nil {
		return nil, err
	}
	return launchJudge(ctx, exe, judgeSHA256, url, remember)
}

func launchJudge(ctx context.Context, exe, digest, url string, remember bool) (<-chan int, error) {
	if !judgeURL.MatchString(url) {
		return nil, errors.New("unsupported judge URL")
	}
	path, err := bundle.VerifiedSibling(exe, "verd-judge", digest)
	if err != nil {
		return nil, err
	}
	args := []string{url}
	if remember {
		args = append(args, "--remember")
	}
	cmd := exec.CommandContext(ctx, path, args...)
	if err = cmd.Start(); err != nil {
		return nil, err
	}
	exit := make(chan int, 1)
	go func() {
		defer close(exit)
		err := cmd.Wait()
		if err == nil {
			exit <- 0
			return
		}
		var status *exec.ExitError
		if errors.As(err, &status) && status.ExitCode() == 3 {
			exit <- 3
			return
		}
		exit <- 2
	}()
	return exit, nil
}

// manualHandoff copies the Solution and opens the submit page, noting what went wrong.
func (s *submitter) manualHandoff(ctx context.Context, st *Started, src []byte, prefs judgePreferences) <-chan int {
	url := submitURL(st.Problem)
	if clip := s.env.ClipboardCommand(); clip != nil {
		if err := s.run(clip, src); err != nil {
			st.Notes = append(st.Notes, "clipboard tool failed: "+err.Error())
		}
	}
	if prefs.compact() {
		exit, err := s.judge(ctx, url, prefs.Remember)
		if err == nil {
			mode := "private"
			if prefs.Remember {
				mode = "remember login requested"
			}
			st.Notes = append(st.Notes, "Compact judge ("+mode+"). Review, paste and submit manually.", url)
			return exit
		}
		st.Notes = append(st.Notes, "Compact window unavailable: "+err.Error()+". Using the regular browser.")
	}
	if note := s.regularBrowser(url); note != "" {
		st.Notes = append(st.Notes, note)
	}
	if prefs.compact() || s.cfg.SubmitMode != "auto" {
		st.Notes = append(st.Notes, "paste and submit at "+url)
	} else {
		st.Notes = append(st.Notes, url)
	}
	return nil
}

func (s *submitter) regularBrowser(url string) string {
	open := s.env.OpenCommand(url)
	if open == nil {
		return "no browser opener found"
	}
	if err := s.run(open, nil); err != nil {
		return "could not open the browser: " + err.Error()
	}
	return ""
}

// Merge window feedback with the existing verdict stream, without delaying
// polling until someone closes the window. A window exit is never a verdict.
func (s *submitter) judgeUpdates(ctx context.Context, st *Started, raw <-chan submit.Update, exit <-chan int) *Started {
	if exit == nil {
		st.Updates = raw
		return st
	}
	out := make(chan submit.Update, 4)
	st.Updates = out
	go func() {
		defer close(out)
		for raw != nil || exit != nil {
			var u submit.Update
			select {
			case <-ctx.Done():
				return
			case event, ok := <-raw:
				if !ok {
					return
				}
				u = event
			case code := <-exit:
				exit = nil
				if ctx.Err() != nil {
					return
				}
				switch code {
				case 0:
					continue
				case 3:
					u.Text = "Opening the regular browser at your request."
					if note := s.regularBrowser(submitURL(st.Problem)); note != "" {
						u.Text = note
					}
				default:
					u.Text = "Compact window failed. Open the submit URL above in your browser."
				}
			}
			select {
			case out <- u:
			case <-ctx.Done():
				return
			}
			if u.Final {
				return
			}
		}
	}()
	return st
}
