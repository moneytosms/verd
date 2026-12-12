package main

import (
	"fmt"
	"path/filepath"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/store"
)

// BenchmarkLifecycle measures a warm, on-disk cache. No network, terminal,
// browser or child process is included in these timings.
func BenchmarkLifecycle(b *testing.B) {
	db := filepath.Join(b.TempDir(), "verd.db")
	s, err := store.Open(db)
	if err != nil {
		b.Fatal(err)
	}
	defer s.Close()
	ps := make([]cf.Problem, 12000)
	for i := range ps {
		ps[i] = cf.Problem{ContestID: i/6 + 1, Index: string(rune('A' + i%6)), Name: fmt.Sprintf("Problem %d", i), Rating: 800 + i%16*100, Tags: []string{"implementation", "math"}}
	}
	if err = s.SaveProblemset(ps, time.Unix(123, 0)); err != nil {
		b.Fatal(err)
	}
	b.Run("Startup", func(b *testing.B) {
		for b.Loop() {
			conn, err := store.Open(db)
			if err != nil {
				b.Fatal(err)
			}
			d, err := loadData(conn, "")
			conn.Close()
			if err != nil || len(d.Problems) != len(ps) {
				b.Fatal(err)
			}
		}
	})
	for _, tc := range []struct{ name, query string }{{"Page50", ""}, {"Search50", "Problem 11"}} {
		b.Run(tc.name, func(b *testing.B) {
			for b.Loop() {
				rows, n, err := s.Catalog(b.Context(), store.CatalogQuery{Limit: 50, Query: tc.query})
				if err != nil || len(rows) != 50 || n < 50 {
					b.Fatal(err, n)
				}
			}
		})
	}
	b.Run("Catalog", func(b *testing.B) {
		for b.Loop() {
			p, err := s.Problems()
			if err != nil || len(p) != len(ps) {
				b.Fatal(err)
			}
		}
	})
}
