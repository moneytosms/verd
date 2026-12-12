package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/submit"
)

func TestJudgeHelperContract(t *testing.T) {
	dir := t.TempDir()
	exe := filepath.Join(dir, "verd")
	helper := filepath.Join(dir, "verd-judge")
	log := filepath.Join(dir, "args")
	t.Setenv("LOG", log)
	script := []byte("#!/bin/sh\nprintf '%s\\n' \"$@\" > \"$LOG\"\nexit \"$EXIT\"\n")
	digest := fmt.Sprintf("%x", sha256.Sum256(script))
	if err := os.WriteFile(helper, script, 0700); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	for _, tc := range []struct {
		url      string
		remember bool
		exit     int
	}{
		{"https://codeforces.com/contest/1900/submit/A", false, 0},
		{"https://codeforces.com/gym/10/submit/A2", true, 2},
		{"https://cses.fi/problemset/submit/1068/", true, 3},
	} {
		t.Setenv("EXIT", fmt.Sprint(tc.exit))
		done, err := launchJudge(ctx, exe, digest, tc.url, tc.remember)
		if err != nil {
			t.Fatal(err)
		}
		if got := <-done; got != tc.exit {
			t.Fatalf("got exit %d want %d", got, tc.exit)
		}
		want := tc.url + "\n"
		if tc.remember {
			want += "--remember\n"
		}
		if got, err := os.ReadFile(log); err != nil || string(got) != want {
			t.Fatalf("args %q want %q, %v", got, want, err)
		}
	}
	for _, url := range []string{"file:///tmp/test", "https://codeforces.com/contest/1900/submit/A?foo=bar", "https://codeforces.com.invalid/contest/1900/submit/A", "--remember", "https://cses.fi/problemset/submit/0/"} {
		if _, err := launchJudge(ctx, exe, digest, url, false); err == nil {
			t.Fatalf("accepted %s", url)
		}
	}
	if _, err := launchJudge(ctx, exe, "", submit.URL(1900, "A"), false); err == nil {
		t.Fatal("no build pin accepted")
	}
}

func TestJudgeCompactManualAndVerdict(t *testing.T) {
	var calls []ran
	s := testSubmitter(t, fakeCF(t, "OK"), &calls)
	s.cfg.SubmitMode = "direct"
	s.cfg.SubmitWindow = "compact"
	s.direct = func(context.Context, int, string, int, []byte) error {
		t.Fatal("compact handoff cannot post")
		return nil
	}
	// Keep the simulated window open. Polling must not depend on window close.
	exit := make(chan int)
	s.judge = func(_ context.Context, url string, remember bool) (<-chan int, error) {
		if remember || url != submit.URL(1900, "A") {
			t.Fatalf("bad handoff: %q %v", url, remember)
		}
		return exit, nil
	}
	st, err := s.begin(context.Background(), cf.Problem{ContestID: 1900, Index: "A"}, "cpp")
	if err != nil {
		t.Fatal(err)
	}
	var out bytes.Buffer
	if err := printSubmit(&out, st); err != nil || !strings.Contains(out.String(), "Accepted") || !strings.Contains(out.String(), "private") {
		t.Fatal(err, out.String())
	}
	if len(calls) != 1 || calls[0].argv[0] != "wl-copy" || calls[0].stdin != "int main(){}\n" {
		t.Fatalf("calls %v", calls)
	}
}

func TestJudgeBrowserChoice(t *testing.T) {
	for _, code := range []int{0, 2, 3} {
		var calls []ran
		s := testSubmitter(t, fakeCF(t, "OK"), &calls)
		st := &Started{Problem: cf.Problem{ContestID: 1068, Index: "cses"}}
		exit := make(chan int, 1)
		exit <- code
		s.judgeUpdates(context.Background(), st, nil, exit)
		var note string
		for u := range st.Updates {
			if u.Final {
				t.Fatal("window exit became a Verdict")
			}
			note = u.Text
		}
		if code == 3 {
			if len(calls) != 1 || calls[0].argv[1] != "https://cses.fi/problemset/submit/1068/" || !strings.Contains(note, "your request") {
				t.Fatal(calls, note)
			}
		} else if len(calls) > 0 || (code == 2 && !strings.Contains(note, "failed")) {
			t.Fatalf("unexpected fallback for %d: %+v %q", code, calls, note)
		}
	}
}

func TestJudgeUnavailableAndLiveOptOut(t *testing.T) {
	var calls []ran
	s := testSubmitter(t, fakeCF(t, "OK"), &calls)
	s.settingsPath = filepath.Join(t.TempDir(), "config.toml")
	for key, value := range map[string]string{"submit_window": "compact", "remember_submit_login": "true"} {
		if err := config.Set(s.settingsPath, key, value); err != nil {
			t.Fatal(err)
		}
	}
	if p, err := s.windowPreferences(); !p.compact() || !p.Remember || err != nil {
		t.Fatalf("prefs %+v %v", p, err)
	}
	if err := config.Set(s.settingsPath, "remember_submit_login", "false"); err != nil {
		t.Fatal(err)
	}
	s.judge = func(_ context.Context, url string, remember bool) (<-chan int, error) {
		if remember {
			t.Fatal("stale login opt-in")
		}
		return nil, errors.New("not bundled")
	}
	st, err := s.begin(context.Background(), cf.Problem{ContestID: 1900, Index: "A"}, "cpp")
	if err != nil {
		t.Fatal(err)
	}
	for range st.Updates {
	}
	if len(calls) != 2 || calls[1].argv[0] != "xdg-open" || !strings.Contains(strings.Join(st.Notes, " "), "regular browser") {
		t.Fatal(calls, st.Notes)
	}
}

func TestJudgeManualBoundary(t *testing.T) {
	for _, tc := range []struct {
		name, settings string
		compact        bool
	}{
		{"missing", "", false},
		{"opt out", `submit_mode = "browser"`, false},
		{"compact helper absent", `submit_mode = "direct"
submit_window = "compact"`, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			var calls []ran
			s := testSubmitter(t, fakeCF(t, "OK"), &calls)
			s.cfg.SubmitMode = "direct"
			s.settingsPath = filepath.Join(t.TempDir(), "config.toml")
			if tc.settings != "" {
				if err := os.WriteFile(s.settingsPath, []byte(tc.settings), 0600); err != nil {
					t.Fatal(err)
				}
			}
			s.direct = func(context.Context, int, string, int, []byte) error {
				t.Fatal("manual route must not post")
				return nil
			}
			launched := false
			s.judge = func(context.Context, string, bool) (<-chan int, error) {
				launched = true
				return nil, errors.New("unavailable")
			}
			st, err := s.begin(context.Background(), cf.Problem{ContestID: 1900, Index: "A"}, "cpp")
			if err != nil {
				t.Fatal(err)
			}
			for range st.Updates {
			}
			if st.Direct || launched != tc.compact || len(calls) != 2 || calls[0].argv[0] != "wl-copy" || calls[1].argv[0] != "xdg-open" {
				t.Fatalf("unexpected handoff: %+v, helper=%t", calls, launched)
			}
		})
	}
}
