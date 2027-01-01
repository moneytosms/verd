package tui

import (
	"math/rand"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/session"
	"github.com/moneytosms/verd/internal/store"
)

func TestRoundPicksClimbAndNeverRepeat(t *testing.T) {
	var ps []cf.Problem
	for i := range 40 {
		ps = append(ps, cf.Problem{ContestID: 100 + i, Index: "A", Rating: 800 + 100*(i%8)})
	}
	none := func(cf.Problem) store.Status { return store.StatusNone }
	for seed := range int64(20) {
		got := RoundPicks(ps, none, Filter{MinRating: 800, MaxRating: 1400}, 4, rand.New(rand.NewSource(seed)))
		if len(got) != 4 || !slices.IsSortedFunc(got, func(a, b cf.Problem) int { return a.Rating - b.Rating }) {
			t.Fatalf("seed %d: %+v", seed, got)
		}
		seen := map[string]bool{}
		for _, p := range got {
			if seen[session.ID(p)] || p.Rating > 1400 {
				t.Fatalf("seed %d repeats or leaves the range: %+v", seed, got)
			}
			seen[session.ID(p)] = true
		}
	}
	if got := RoundPicks(ps[:2], none, Filter{}, 3, rand.New(rand.NewSource(1))); got != nil {
		t.Fatalf("too few Problems should give no round: %+v", got)
	}
}

func TestRoundFromThePicker(t *testing.T) {
	now := time.Unix(10_000, 0)
	var started session.Session
	saved := session.Stats{}
	deps := Deps{
		Now:              func() time.Time { return now },
		StartRound:       func(s session.Session) error { started = s; return nil },
		EndSession:       func() error { return nil },
		SaveSessionStats: func(st session.Stats) error { saved = st; return nil },
		SaveReport:       func(session.Session, string) (string, error) { return "/w/rounds/r.md", nil },
	}
	m := New(nil, "", deps).WithData(Data{Problems: pickProblems()}).WithRand(rand.New(rand.NewSource(7)))
	m.width, m.height = 160, 40
	m, _ = send(m, "4")
	m, _ = send(m, "t")
	if m.input == nil {
		t.Fatalf("t should ask for the size of the round:\n%s", plain(m))
	}
	for range 10 {
		m, _ = send(m, "backspace")
	}
	m = typeText(m, "2 x")
	m, _ = send(m, "enter")
	if m.sess != nil || !strings.Contains(plain(m), "problems and minutes") {
		t.Fatalf("a bad size should say so:\n%s", plain(m))
	}
	m, _ = send(m, "backspace")
	m = typeText(m, "45")
	m, _ = send(m, "enter")
	if started.Mode != session.Round || len(started.Problems) != 2 || started.End-started.Start != 45*60 {
		t.Fatalf("round: %+v\n%s", started, plain(m))
	}
	if !m.cmOn() || session.ID(*m.open) != started.Problems[0] {
		t.Fatalf("the first Problem should open: %+v", m.open)
	}
	mustHave(t, plain(m), "2 problems in 45 minutes", "▸A", " B")
	m = alt(m, 'n')
	if session.ID(*m.open) != started.Problems[1] {
		t.Fatalf("alt+n: %+v", m.open)
	}
	m = m.cmCountRun("AC")
	if len(saved) != 1 {
		t.Fatalf("a passing run should be kept: %+v", saved)
	}
	m = alt(m, 'x')
	m, _ = send(m, "e")
	if m.sess != nil {
		t.Fatal("e should end the round")
	}
}
