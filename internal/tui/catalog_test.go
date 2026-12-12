package tui

import (
	"slices"
	"testing"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/session"
	"github.com/moneytosms/verd/internal/store"
)

func TestCatalogSnapshotAndSourceIsolation(t *testing.T) {
	c := cf.Contest{ID: 7, Name: "Round seven", Phase: "CODING"}
	data := Data{Contests: []cf.Contest{c}, Problems: []cf.Problem{
		{ContestID: 7, Index: "B", Name: "Tree"},
		{ContestID: 7, Index: cf.SourceCSES, Name: "Collatz"},
		{ContestID: 7, Index: "A", Name: "Graph"},
	}}
	old := New(nil, "", Deps{}).WithData(data)
	if ps := old.contestProblems(c); len(ps) != 2 || ps[0].Index != "A" || ps[1].Index != "B" {
		t.Fatalf("mixed source or order: %+v", ps)
	}
	old.conQ = "Collatz"
	old = old.keepContestVisible()
	if len(old.contestIdxs()) != 0 {
		t.Fatal("CSES task should not match a Codeforces contest")
	}
	fresh := old.WithData(Data{Contests: data.Contests, Problems: []cf.Problem{{ContestID: 7, Index: "C", Name: "Collatz"}}})
	if !slices.Equal(contestIDs(fresh), []int{7}) || fresh.contestProblems(c)[0].Index != "C" {
		t.Fatal("refreshed match not found")
	}
	if len(old.contestIdxs()) != 0 || len(old.contestProblems(c)) != 2 || data.Problems[0].Index != "B" {
		t.Fatal("mutated earlier model or caller's input")
	}
}

func TestContestFiltersFollowUpdatedMarksAndLiveStandings(t *testing.T) {
	data := Data{Problems: []cf.Problem{{ContestID: 7, Index: "B"}, {ContestID: 8, Index: "A"}}, Contests: []cf.Contest{{ID: 7, Phase: "CODING"}, {ID: 8, Phase: "FINISHED"}}}
	m := New(nil, "", Deps{}).WithData(data).setChip("s")
	if len(contestIDs(m)) != 0 {
		t.Fatal("no initial solves")
	}
	m = m.WithStatuses(map[string]store.Status{"8A": store.StatusSolved})
	if !slices.Equal(contestIDs(m), []int{8}) {
		t.Fatal("lost new solved mark")
	}
	data.Session = &session.Session{ContestID: 7, Mode: session.Live}
	m = m.WithData(data)
	if len(contestIDs(m)) != 0 {
		t.Fatal("filter retained stale solves")
	}
	standing := &cf.Standing{
		Contest:  data.Contests[0],
		Problems: data.Problems[:1],
		Row:      &cf.StandingRow{Results: []cf.ProblemResult{{Points: 100}}},
	}
	m = m.onStanding(standingMsg{id: 8, st: standing})
	if len(contestIDs(m)) != 0 || m.standing != nil {
		t.Fatal("standing from another session changed the filter")
	}
	m = m.onStanding(standingMsg{id: data.Session.ContestID, st: standing})
	if !slices.Equal(contestIDs(m), []int{7}) {
		t.Fatalf("live row did not refresh filter: %v", contestIDs(m))
	}
}

func TestCatalogRankingStableAndExplicitSortWins(t *testing.T) {
	ps := []cf.Problem{
		{ContestID: 4, Index: "A", Name: "Wet And Tall", Rating: 800},
		{ContestID: 3, Index: "A", Name: "Water", Rating: 1300},
		{ContestID: 1, Index: "B", Name: "Water", Rating: 1000},
	}
	m := New(ps, "", Deps{}).WithStatuses(map[string]store.Status{"3A": store.StatusSolved})
	m.filter.Search = "wat"
	order := func(m Model) []int {
		var out []int
		for _, p := range m.refilter().visible {
			out = append(out, p.ContestID)
		}
		return out
	}
	if got := order(m); !slices.Equal(got, []int{3, 1, 4}) {
		t.Fatalf("score or stable tie changed: %v", got)
	}
	m.sortBy = "rating"
	if got := order(m); !slices.Equal(got, []int{4, 1, 3}) {
		t.Fatalf("explicit sort lost: %v", got)
	}
	m.filter.Unsolved = true
	if got := order(m); !slices.Equal(got, []int{4, 1}) {
		t.Fatalf("status ignored: %v", got)
	}
}
