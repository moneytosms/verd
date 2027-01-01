package main

import (
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/session"
	"github.com/moneytosms/verd/internal/store"
)

// blind hides what a contest would hide while its session runs: the ratings, tags and solved
// counts of its problems, and marks made before it started. A round hides nothing.
type blind struct {
	session *session.Session
	rows    map[string]session.Row
}

func hidden(s *store.Store) (blind, error) {
	cur, err := s.Session()
	if err != nil || cur == nil || cur.IsRound() {
		return blind{}, err
	}
	subs, err := s.AllSubmissions()
	if err != nil {
		return blind{}, err
	}
	keys := map[string]bool{}
	for _, x := range subs {
		if x.Problem.ContestID == cur.ContestID {
			keys[x.Problem.Index] = true
		}
	}
	b := blind{cur, map[string]session.Row{}}
	list := make([]string, 0, len(keys))
	for k := range keys {
		list = append(list, k)
	}
	for _, r := range session.Score(*cur, list, subs).Rows {
		b.rows[r.Index] = r
	}
	return b, nil
}

func (b blind) contest(p cf.Problem) bool { return b.session != nil && b.session.Has(p) }

func (b blind) status(p cf.Problem) store.Status {
	switch r := b.rows[p.Index]; {
	case r.Solved:
		return store.StatusSolved
	case r.Wrong > 0:
		return store.StatusAttempted
	}
	return store.StatusNone
}

func (b blind) apply(p *cf.Problem, status *string) {
	if !b.contest(*p) {
		return
	}
	p.Rating, p.Tags, p.SolvedCount = 0, nil, 0
	*status = statusWord(b.status(*p))
}

func statusWord(s store.Status) string {
	return map[store.Status]string{store.StatusSolved: "solved", store.StatusAttempted: "attempted", store.StatusNone: "unsolved"}[s]
}
