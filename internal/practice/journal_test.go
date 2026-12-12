package practice

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/config"
)

func TestStartIsRepeatable(t *testing.T) {
	cfg := config.Default()
	cfg.Workspace = filepath.Join(t.TempDir(), "workspace with spaces")
	for _, lang := range []string{"cpp", "c", "python"} {
		l, err := Start(cfg, lang)
		if err != nil || !l.Created {
			t.Fatalf("%s: %v %+v", lang, err, l)
		}
		if err := os.WriteFile(l.Path, []byte("mine"), 0600); err != nil {
			t.Fatal(err)
		}
		l, err = Start(cfg, lang)
		if err != nil || l.Created {
			t.Fatalf("resume: %v %+v", err, l)
		}
		if b, _ := os.ReadFile(l.Path); string(b) != "mine" {
			t.Fatal("overwrote solution")
		}
	}
	if _, err := Start(cfg, "not-a-language"); err == nil {
		t.Fatal("accepted unsupported language")
	}
}

func TestStartRejectsSymlinkEscape(t *testing.T) {
	cfg := config.Default()
	cfg.Workspace = t.TempDir()
	outside := t.TempDir()
	if err := os.Symlink(outside, filepath.Join(cfg.Workspace, "0")); err != nil {
		t.Skip(err)
	}
	if _, err := Start(cfg, "python"); err == nil {
		t.Fatal("wrote outside workspace")
	}
	if entries, err := os.ReadDir(outside); err != nil || len(entries) != 0 {
		t.Fatalf("outside: %v %v", entries, err)
	}
}

func journal(t testing.TB, dir string) *Journal {
	t.Helper()
	j, err := Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { j.Close() })
	return j
}

func TestReviewQueueDurableAndScoped(t *testing.T) {
	path := filepath.Join(t.TempDir(), "data ?#")
	a := journal(t, path)
	b := journal(t, path)
	now := time.Unix(9000, 0)
	for _, s := range []struct{ root, path string }{{"/w", "/w/a"}, {"/w", "/w/b"}, {"/other", "/other/f"}} {
		if err := a.Add(s.root, s.path, "1A", "bounds", now); err != nil {
			t.Fatal(err)
		}
	}
	if err := b.Add("/w", "/w/a", "1A", "", now); err != nil {
		t.Fatal(err)
	}
	for i, days := range []int64{1, 3, 7, 14, 14} {
		if err := b.Later("/w/a", now); err != nil {
			t.Fatal(err)
		}
		list, err := a.Queue("/w")
		if err != nil || len(list) != 2 || list[0].Path != "/w/b" || list[1].Due != 9000+days*86400 || list[1].Reviews != i+1 || list[1].Note != "bounds" {
			t.Fatalf("schedule: %+v, %v", list, err)
		}
	}
	if err := a.Done("/w/a"); err != nil {
		t.Fatal(err)
	}
	if err := b.Done("/w/a"); err == nil {
		t.Fatal("silently removed missing review")
	}
	if err := a.Later("/w/a", now); err == nil {
		t.Fatal("rescheduled missing review")
	}
}

func TestFailureRoundTripAndCaps(t *testing.T) {
	j := journal(t, t.TempDir())
	f := Failure{Summary: Summary{Path: "a", ID: "1A", Name: "stress", Verdict: "mismatch", Revision: "first", Seed: 4, LastSeed: 8, Timestamp: 100}, Input: "3\xff\x00", Expected: "4", Actual: "0", Stderr: "err", Mode: "tokens", Checker: true, TimeMS: 2000, Epsilon: 1e-6}
	if err := j.Save("/w", f); err != nil {
		t.Fatal(err)
	}
	got, err := j.Load("a")
	if err != nil || got != f {
		t.Fatalf("roundtrip: %+v, %v", got, err)
	}
	f.Revision = "second"
	f.Actual = strings.Repeat("x", maxLog+1)
	if err := j.Save("/w", f); err != nil {
		t.Fatal(err)
	}
	f.Input = strings.Repeat("x", MaxCase+1)
	if err := j.Save("/w", f); err == nil {
		t.Fatal("oversized input saved")
	}
	got, err = j.Load("a")
	if err != nil || !got.Truncated || len(got.Actual) != maxLog || got.Revision != "second" {
		t.Fatal("wrong latest record", err)
	}
	recent, err := j.Recent("/w")
	if err != nil || len(recent) != 1 || recent[0] != got.Summary {
		t.Fatalf("recent: %+v %v", recent, err)
	}
	if err := j.Forget("a"); err != nil {
		t.Fatal(err)
	}
	if _, err := j.Load("a"); err == nil {
		t.Fatal("forgotten failure still available")
	}
}

func BenchmarkJournal(b *testing.B) {
	j := journal(b, b.TempDir())
	for i := range 100 {
		path := fmt.Sprintf("/w/%d/A/main.py", i)
		if err := j.Add("/w", path, "1A", "bounds", time.Unix(100, 0)); err != nil {
			b.Fatal(err)
		}
		if err := j.Save("/w", Failure{Summary: Summary{Path: path, Name: "sample-1", Verdict: "WA"}, Input: strings.Repeat("a", 16384)}); err != nil {
			b.Fatal(err)
		}
	}
	b.Run("Queue100", func(b *testing.B) {
		for b.Loop() {
			if q, err := j.Queue("/w"); err != nil || len(q) != 100 {
				b.Fatal(err)
			}
		}
	})
	b.Run("Recent100", func(b *testing.B) {
		for b.Loop() {
			if q, err := j.Recent("/w"); err != nil || len(q) != 100 {
				b.Fatal(err)
			}
		}
	})
	b.Run("Load16KiB", func(b *testing.B) {
		for b.Loop() {
			if _, err := j.Load("/w/0/A/main.py"); err != nil {
				b.Fatal(err)
			}
		}
	})
}
