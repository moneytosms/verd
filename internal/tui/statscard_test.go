package tui

import (
	"github.com/moneytosms/verd/internal/stats"
	"github.com/moneytosms/verd/internal/store"
	"strings"
	"testing"
)

func TestStatsCardDialog(t *testing.T) {
	var got stats.CardOptions
	saved := ""
	deps := Deps{ExportStats: func(path string, o stats.CardOptions) (string, error) { got = o; saved = path; return path, nil }}
	m := New(nil, "", deps).WithData(Data{Stats: stats.Stats{Solved: 3}, Statuses: map[string]store.Status{"55cses": store.StatusSolved, "3A": store.StatusSolved, "56cses": store.StatusAttempted}})
	m, _ = send(m, "3")
	if !strings.Contains(plain(m), "Total 4   Codeforces 3   CSES 1") {
		t.Fatal(plain(m))
	}
	m, _ = send(m, "e")
	if m.card == nil || m.card.options.IncludeProfile || m.card.options.IncludeProblems || !strings.Contains(plain(m), "Export stats") {
		t.Fatal("expected private preview")
	}
	m, _ = send(m, "p")
	m, _ = send(m, "esc")
	if m.card != nil || saved != "" {
		t.Fatal("cancelled export wrote a file")
	}
	for _, k := range []string{"e", "f", "t", "l"} {
		m, _ = send(m, k)
	}
	m, cmd := send(m, "enter")
	if m.card != nil || cmd == nil || saved != "" {
		t.Fatal("expected asynchronous save")
	}
	done, ok := cmd().(cardSaved)
	if !ok || !strings.HasSuffix(saved, ".png") || got.Theme != "light" || got.IncludeProfile || !got.IncludeProblems {
		t.Fatalf("saved %s: %+v", saved, got)
	}
	model, _ := m.Update(done)
	if !strings.Contains(model.(Model).Notice, saved) {
		t.Fatal("missing saved location")
	}
	// An empty attempted list must never select index -1.
	m, _ = send(m, "n")
	m, _ = send(m, "enter")
	if m.statsSel < 0 || m.open != nil {
		t.Fatal("selected an absent problem")
	}
}
