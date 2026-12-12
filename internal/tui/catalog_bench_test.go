package tui

import (
	"fmt"
	"strings"
	"testing"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/store"
)

// catalogFixture models a local snapshot, not a live network request.
func catalogFixture() Data {
	d := Data{Statuses: make(map[string]store.Status)}
	for id := 1; id <= 2000; id++ {
		d.Contests = append(d.Contests, cf.Contest{ID: id, Start: int64(id) * 600, Name: fmt.Sprintf("Codeforces Round %d (Div. 2)", id), Phase: "FINISHED"})
		for c := 'A'; c <= 'F'; c++ {
			p := cf.Problem{ContestID: id, Index: string(c), Name: fmt.Sprintf("Shortest paths %d %c", id, c), Rating: 1400, Tags: []string{"graphs", "dp"}}
			d.Problems = append(d.Problems, p)
			if c == 'B' && id%3 == 0 {
				d.Statuses[p.Code()] = store.StatusSolved
			}
		}
	}
	return d
}

func BenchmarkCatalog(b *testing.B) {
	d := catalogFixture()
	deps := Deps{Load: func(cf.Problem, bool) (*scrape.Detail, error) {
		return &scrape.Detail{Statement: `<div class="problem-statement"><div><p>Given a tree on $$$n$$$ vertices, find the shortest path.</p></div></div>`, TimeLimitMS: 1000, MemoryLimitMB: 256, Samples: []scrape.Sample{{Input: "2 1\n1 2\n", Output: "1\n"}}}, nil
	}}
	b.Run("StartupModel", func(b *testing.B) {
		for b.Loop() {
			m := New(d.Problems, "", deps).WithData(d)
			if len(m.visible) != 12000 {
				b.Fatal("missing problems")
			}
		}
	})
	m := New(d.Problems, "", deps).WithData(d)
	m.width, m.height = 120, 40
	b.Run("OpenCached", func(b *testing.B) {
		for b.Loop() {
			opened, cmd := send(m, "enter")
			ready, _ := opened.Update(cmd())
			if ready.(Model).detail == nil {
				b.Fatal("no detail")
			}
			_ = ready.View()
		}
	})
	b.Run("SearchProblems", func(b *testing.B) {
		base := m
		base.filter.Search = "path #dp"
		for b.Loop() {
			if len(base.refilter().visible) != 12000 {
				b.Fatal("bad matches")
			}
		}
	})
	for _, test := range []struct{ name, query string }{{"Scroll", ""}, {"FilteredScroll", "path"}} {
		b.Run(test.name, func(b *testing.B) {
			page := m
			page.conQ = test.query
			page = page.keepContestVisible()
			page.contestCursor = 900
			var buf strings.Builder
			page.viewContests(&buf) // first frame primes any lazy indexes
			step := 1
			for b.Loop() {
				page = page.contestMove(step)
				step = -step
				buf.Reset()
				page.viewContests(&buf)
				if buf.Len() == 0 {
					b.Fatal("empty screen")
				}
			}
		})
	}
}
