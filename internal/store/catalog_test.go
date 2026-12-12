package store

import (
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
)

func TestCatalogPage(t *testing.T) {
	s, err := Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	ps := []cf.Problem{{ContestID: 10, Index: "A", Name: "Water", Rating: 800, Tags: []string{"math"}},
		{ContestID: 10, Index: "B", Name: "Water percentage %", Rating: 1100},
		{ContestID: 11, Index: "B", Name: "Tower"},
		{ContestID: 1, Index: "cses", Name: "Water"}}
	if err := s.AddProblems(ps); err != nil {
		t.Fatal(err)
	}
	if err := s.SaveContests([]cf.Contest{{ID: 11, Phase: "CODING"}}, time.Now()); err != nil {
		t.Fatal(err)
	}
	if err := s.SetMark(10, "A", true); err != nil {
		t.Fatal(err)
	}
	if _, err := s.db.Exec("INSERT INTO submissions(id,contest_id,idx,language,verdict,created_at) VALUES(1,10,'B','cpp','WA',1),(2,11,'B','cpp','OK',2)"); err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct {
		q     CatalogQuery
		n     int
		first string
	}{
		{CatalogQuery{}, 4, "11B"},
		{CatalogQuery{Offset: 1}, 4, "10A"},
		{CatalogQuery{Offset: 4}, 4, ""},
		{CatalogQuery{Query: "mAtH"}, 1, "10A"},
		{CatalogQuery{Source: "cf", Query: "Water"}, 2, "10A"},
		{CatalogQuery{Status: "attempted"}, 1, "10B"},
		{CatalogQuery{MaxRating: 900}, 1, "10A"},
		{CatalogQuery{Status: "solved"}, 2, "11B"},
		{CatalogQuery{Query: "%"}, 1, "10B"},
		{CatalogQuery{Query: "' OR 1=1 --"}, 0, ""},
		{CatalogQuery{Query: "cses:1"}, 1, "CSES1"},
		{CatalogQuery{Key: &ps[0]}, 1, "10A"},
	} {
		tc.q.Limit = 1
		es, n, err := s.Catalog(t.Context(), tc.q)
		if err != nil || n != tc.n || len(es) > 1 {
			t.Fatalf("%+v: %v n=%d %v", tc, es, n, err)
		}
		got := ""
		if len(es) > 0 {
			got = es[0].Problem.Code()
			if es[0].Problem.Live != (got == "11B") {
				t.Fatal(es)
			}
		}
		if got != tc.first {
			t.Fatalf("%+v got %s", tc, got)
		}
	}
}
