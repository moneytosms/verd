package session

import (
	"fmt"
	"slices"
	"time"

	"github.com/moneytosms/verd/internal/cf"
)

// Round is a timed set of problems of one's own choosing, from any contest or CSES.
// It is scored on local Test Runs: nothing has to be submitted.
const Round = "round"

// ID names a problem across sources: "1900A" or "cses:1068".
func ID(p cf.Problem) string {
	if p.Source() == cf.SourceCSES {
		return fmt.Sprintf("cses:%d", p.ContestID)
	}
	return p.Code()
}

// IsRound reports whether the session is a round rather than a Codeforces contest.
func (s Session) IsRound() bool { return s.Mode == Round }

// Has reports whether p is one of the session's problems.
func (s Session) Has(p cf.Problem) bool {
	if s.IsRound() {
		return slices.Contains(s.Problems, ID(p))
	}
	return p.ContestID == s.ContestID && p.Source() == cf.SourceCF
}

// Key is what p's results are kept under: its index in a contest, its ID in a round, where two
// problems can share an index.
func (s Session) Key(p cf.Problem) string {
	if s.IsRound() {
		return ID(p)
	}
	return p.Index
}

// Running reports whether the clock is going.
func (s Session) Running(now time.Time) bool { return s.Started(now) && !s.Over(now) }

// Ran records a finished Test Run. Runs after the first passing one no longer count against it.
func (st Stats) Ran(key string, green bool, now time.Time) {
	ps := st.Of(key)
	ps.Runs++
	switch {
	case green:
		ps.Green++
		if ps.Passed == 0 {
			ps.Passed = now.Unix()
		}
	case ps.Passed == 0:
		ps.Failed++
	}
}

// Merge adds what other saw. Two processes can watch the same session, so neither may undo the other.
func (st Stats) Merge(other Stats) {
	first := func(a, b int64) int64 {
		if a == 0 || b != 0 && b < a {
			return b
		}
		return a
	}
	for key, o := range other {
		if o == nil {
			continue
		}
		ps := st.Of(key)
		ps.FirstOpen, ps.Passed = first(ps.FirstOpen, o.FirstOpen), first(ps.Passed, o.Passed)
		ps.Seconds, ps.Runs, ps.Green, ps.Failed = max(ps.Seconds, o.Seconds), max(ps.Runs, o.Runs), max(ps.Green, o.Green), max(ps.Failed, o.Failed)
	}
}

// ScoreRound scores a round the way a contest is scored, with a passing Test Run for an Accepted.
func ScoreRound(s Session, st Stats) Result {
	res := Result{Rows: make([]Row, len(s.Problems))}
	for i, key := range s.Problems {
		r := &res.Rows[i]
		r.Index = key
		ps := st[key]
		if ps == nil {
			continue
		}
		r.Wrong = ps.Failed
		if ps.Passed > 0 {
			r.Solved, r.Minute = true, int(max(0, ps.Passed-s.Start)/60)
			res.Solved++
			res.Penalty += r.Minute + PenaltyMinutes*r.Wrong
		}
	}
	return res
}

// Line is the one-line status: mode, clock and score.
func (s Session) Line(score string, now time.Time) string {
	switch {
	case !s.Started(now):
		return s.Mode + "  starts in " + Clock(s.UntilStart(now))
	case s.End > 0:
		return s.Mode + "  " + Clock(s.Left(now)) + " left  " + score
	}
	return s.Mode + "  " + Clock(s.Elapsed(now)) + " elapsed  " + score
}

// Clock formats a duration as h:mm:ss.
func Clock(d time.Duration) string {
	n := int(d.Seconds())
	return fmt.Sprintf("%d:%02d:%02d", n/3600, n/60%60, n%60)
}

// Score is the score text of a locally scored session.
func (s Session) Score(r Result) string {
	line := fmt.Sprintf("solved %d/%d", r.Solved, len(r.Rows))
	if s.IsRound() {
		line = fmt.Sprintf("passed %d/%d", r.Solved, len(r.Rows))
	}
	if s.Mode != Practice {
		line += fmt.Sprintf("  penalty %d", r.Penalty)
	}
	return line
}

// Letter names the i-th problem of a round: A, B, C...
func Letter(i int) string {
	if i < 26 {
		return string(rune('A' + i))
	}
	return fmt.Sprint(i + 1)
}
