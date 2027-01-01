package tui

import (
	"fmt"
	"math/rand"
	"slices"
	"time"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/session"
	"github.com/moneytosms/verd/internal/store"
)

// RoundPicks draws count different Problems matching f, one from each step of its rating range,
// so that a round gets harder like a contest does. nil when there are not enough.
func RoundPicks(problems []cf.Problem, status func(cf.Problem) store.Status, f Filter, count int, rng *rand.Rand) []cf.Problem {
	pool := slices.Clone(problems)
	step := max(1, (f.MaxRating-f.MinRating)/max(1, count))
	var out []cf.Problem
	for i := range count {
		narrow := f
		if f.MinRating > 0 {
			narrow.MinRating = f.MinRating + i*step
			if i < count-1 {
				narrow.MaxRating = narrow.MinRating + step
			}
		}
		p, _, ok := Pick(pool, status, narrow, rng, nil)
		if !ok {
			p, _, ok = Pick(pool, status, f, rng, nil)
		}
		if !ok {
			return nil
		}
		out = append(out, p)
		pool = slices.DeleteFunc(pool, func(q cf.Problem) bool { return session.ID(q) == session.ID(p) })
	}
	slices.SortStableFunc(out, func(a, b cf.Problem) int { return a.Rating - b.Rating })
	return out
}

// roundProblems are the running round's Problems in its own order; one that is not cached still
// opens by its ID.
func (m Model) roundProblems() []cf.Problem {
	byID := make(map[string]cf.Problem, len(m.sess.Problems))
	for _, p := range m.Problems {
		if m.sess.Has(p) {
			byID[session.ID(p)] = p
		}
	}
	out := make([]cf.Problem, 0, len(m.sess.Problems))
	for _, id := range m.sess.Problems {
		p, ok := byID[id]
		if !ok {
			if _, err := fmt.Sscanf(id, "cses:%d", &p.ContestID); err == nil {
				p.Index = cf.SourceCSES
			} else if _, err := fmt.Sscanf(id, "%d%s", &p.ContestID, &p.Index); err != nil {
				continue
			}
		}
		out = append(out, p)
	}
	return out
}

// startRound starts a round from the Picker's filters: "3 60" is three Problems in an hour.
func (m Model) startRound(text string) (Model, tea.Cmd) {
	var count, minutes int
	if n, err := fmt.Sscanf(text, "%d %d", &count, &minutes); n != 2 || err != nil || count < 1 || count > 9 || minutes < 1 || minutes > 600 {
		m.inputErr = "problems and minutes, such as 3 60 (at most 9 and 600)"
		return m, nil
	}
	if m.rng == nil {
		m.rng = rand.New(rand.NewSource(time.Now().UnixNano()))
	}
	ps := RoundPicks(m.enabledProblems(), m.statusOf, m.pickFilter, count, m.rng)
	if ps == nil {
		m.inputErr = "not enough unsolved Problems match the filters"
		return m, nil
	}
	now := m.clock().Unix()
	s := session.Session{Name: fmt.Sprintf("%d problems in %d minutes", count, minutes), Mode: session.Round, Start: now, End: now + int64(minutes)*60}
	for _, p := range ps {
		s.Problems = append(s.Problems, session.ID(p))
	}
	if err := m.deps.StartRound(s); err != nil {
		m.inputErr = clean(err.Error())
		return m, nil
	}
	m.input, m.inputErr = nil, ""
	m.raw.Session, m.raw.SessionStats = &s, session.Stats{}
	m.cm = cmState{rail: m.cm.rail, stats: session.Stats{}}
	m = m.WithData(m.raw)
	m, cmd := m.cmEnsure()
	return m, tea.Batch(sessTick(), cmd)
}
