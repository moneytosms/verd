package main

import (
	"cmp"
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"math/rand"
	"os"
	"os/signal"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/refresh"
	"github.com/moneytosms/verd/internal/session"
	"github.com/moneytosms/verd/internal/store"
	"github.com/moneytosms/verd/internal/tui"
	"github.com/moneytosms/verd/internal/workspace"
)

// Contest sessions and rounds outside the TUI: `verd contest`, `verd round` and the same through
// `verd api` for Desktop and the editor plugins. There is one session at a time, and it lives in
// the store, so every surface shows the same one.

type apiContest struct {
	ID       int    `json:"id"`
	Name     string `json:"name"`
	Phase    string `json:"phase"` // upcoming, running or past
	Type     string `json:"type"`
	Start    int64  `json:"start"`
	Duration int64  `json:"duration"`
	URL      string `json:"url"`
	Solved   int    `json:"solved"`
	Problems int    `json:"problems"` // cached; 0 until fetched
}
type apiContestPage struct {
	Total    int          `json:"total"`
	Contests []apiContest `json:"contests"`
}

type apiSessionProblem struct {
	apiProblem
	Label   string `json:"label"`  // what to call it: the contest's index, or A, B, C in a round
	Result  string `json:"result"` // "12m +1", "-2", "490* +1" or ""
	Minute  int    `json:"minute"`
	Wrong   int    `json:"wrong"`
	Runs    int    `json:"runs"`
	Green   int    `json:"green"`
	Seconds int64  `json:"seconds"`
	Passed  int64  `json:"passed"` // a round: when its tests first passed
}
type apiStandingRow struct {
	Rank   int     `json:"rank"`
	Handle string  `json:"handle"`
	Points float64 `json:"points"`
}
type apiStanding struct {
	Score   string                  `json:"score"`
	Found   bool                    `json:"found"`
	Rank    int                     `json:"rank"`
	Total   int                     `json:"total"`
	Rows    []apiStandingRow        `json:"rows"` // the top, and the rows around yours
	Results map[string]standingCell `json:"results"`
}
type standingCell struct {
	Solved bool   `json:"solved"`
	Minute int    `json:"minute"`
	Wrong  int    `json:"wrong"`
	Text   string `json:"text"`
}
type apiSession struct {
	Active   bool                `json:"active"`
	Mode     string              `json:"mode,omitempty"` // virtual, practice, live or round
	Name     string              `json:"name,omitempty"`
	Contest  int                 `json:"contest,omitempty"`
	URL      string              `json:"url,omitempty"`
	Start    int64               `json:"start,omitempty"`
	End      int64               `json:"end,omitempty"` // 0: no limit
	Now      int64               `json:"now,omitempty"`
	Over     bool                `json:"over,omitempty"`
	Score    string              `json:"score,omitempty"`
	Solved   int                 `json:"solved"`
	Penalty  int                 `json:"penalty"`
	Problems []apiSessionProblem `json:"problems,omitempty"`
	Standing *apiStanding        `json:"standing,omitempty"`
	Note     string              `json:"note,omitempty"`   // why something could not be refreshed
	Report   string              `json:"report,omitempty"` // after end: where the report went
}

// contests is what the commands need; fields are replaced in tests.
type contests struct {
	cfg    config.Config
	store  *store.Store
	client *cf.Client
	now    func() time.Time
}

func contestError(format string, args ...any) error {
	return problemError("session", fmt.Errorf(format, args...))
}

func phase(c cf.Contest, now time.Time) string {
	switch {
	case c.Finished():
		return "past"
	case c.Phase == "BEFORE" && (c.Start <= 0 || now.Unix() < c.Start):
		return "upcoming"
	}
	return "running"
}

// list is the contest list, upcoming ones soonest first, then running and past ones newest first.
func (x contests) list(ctx context.Context, args []string) (apiContestPage, error) {
	page := apiContestPage{Contests: []apiContest{}}
	fs := flag.NewFlagSet("contests", flag.ContinueOnError)
	fs.SetOutput(io.Discard)
	query := fs.String("query", "", "words of the name, or an ID")
	when := fs.String("when", "", "upcoming, running or past")
	limit, offset := fs.Int("limit", 50, "page size"), fs.Int("offset", 0, "records to skip")
	fresh := fs.Bool("refresh", false, "refresh an expired list")
	if err := fs.Parse(args); err != nil {
		return page, usageError(err.Error())
	}
	if fs.NArg() != 0 || *limit < 1 || *limit > 500 || *offset < 0 || len(*query) > 256 || !slices.Contains([]string{"", "upcoming", "running", "past"}, *when) {
		return page, usageError("expected --query TEXT, --when upcoming|running|past, --limit 1 to 500 and a non-negative --offset")
	}
	all, err := x.known(ctx, *fresh)
	if err != nil {
		return page, err
	}
	now := x.now()
	words := strings.Fields(strings.ToLower(*query))
	all = slices.DeleteFunc(all, func(c cf.Contest) bool {
		hay := strings.ToLower(c.Name) + " " + strconv.Itoa(c.ID)
		return *when != "" && phase(c, now) != *when || slices.ContainsFunc(words, func(w string) bool { return !strings.Contains(hay, w) })
	})
	rank := map[string]int{"running": 0, "upcoming": 1, "past": 2}
	slices.SortStableFunc(all, func(a, b cf.Contest) int {
		pa, pb := phase(a, now), phase(b, now)
		if pa == "upcoming" && pb == pa {
			return cmp.Compare(a.Start, b.Start)
		}
		return cmp.Or(rank[pa]-rank[pb], cmp.Compare(b.Start, a.Start))
	})
	page.Total = len(all)
	all = all[min(*offset, len(all)):]
	all = all[:min(*limit, len(all))]
	problems, solved, err := x.progress()
	if err != nil {
		return page, err
	}
	for _, c := range all {
		page.Contests = append(page.Contests, apiContest{c.ID, c.Name, phase(c, now), c.Type, c.Start, c.Duration, fmt.Sprintf("%s/contest/%d", cf.BaseURL, c.ID), solved[c.ID], problems[c.ID]})
	}
	return page, nil
}

// known reads the contest list, fetching it when there is none or when asked to refresh.
func (x contests) known(ctx context.Context, fresh bool) ([]cf.Contest, error) {
	all, err := x.store.Contests()
	if err != nil {
		return nil, problemError("store", err)
	}
	if len(all) > 0 && !fresh {
		return all, nil
	}
	ctx, cancel := context.WithTimeout(ctx, 35*time.Second)
	defer cancel()
	if _, err := refresh.Contests(ctx, x.store, x.client, x.now()); err != nil {
		if len(all) > 0 { // an old list beats none
			return all, nil
		}
		return nil, problemError("refresh", err)
	}
	if all, err = x.store.Contests(); err != nil {
		return nil, problemError("store", err)
	}
	return all, nil
}

// progress counts cached and solved problems by contest. The session's contest shows neither.
func (x contests) progress() (total, solved map[int]int, err error) {
	total, solved = map[int]int{}, map[int]int{}
	ps, err := x.store.Problems()
	if err != nil {
		return nil, nil, problemError("store", err)
	}
	st, err := x.store.Statuses()
	if err != nil {
		return nil, nil, problemError("store", err)
	}
	hide, err := x.store.Session()
	if err != nil {
		return nil, nil, problemError("store", err)
	}
	for _, p := range ps {
		if p.Source() != cf.SourceCF {
			continue
		}
		total[p.ContestID]++
		if st[p.Code()] == store.StatusSolved && (hide == nil || hide.IsRound() || !hide.Has(p)) {
			solved[p.ContestID]++
		}
	}
	return total, solved, nil
}

// contestProblems reads a contest's problems in index order, downloading them when asked.
func (x contests) contestProblems(ctx context.Context, id int, fetch bool) ([]cf.Problem, error) {
	read := func() ([]cf.Problem, error) {
		all, err := x.store.Problems()
		if err != nil {
			return nil, problemError("store", err)
		}
		all = slices.DeleteFunc(all, func(p cf.Problem) bool { return p.ContestID != id || p.Source() != cf.SourceCF })
		slices.SortFunc(all, func(a, b cf.Problem) int { return cmp.Compare(a.Index, b.Index) })
		return all, nil
	}
	ps, err := read()
	if err != nil || len(ps) > 0 || !fetch {
		return ps, err
	}
	ctx, cancel := context.WithTimeout(ctx, 45*time.Second)
	defer cancel()
	if _, err := refresh.ContestProblems(ctx, x.store, x.client, id); err != nil {
		return nil, problemError("refresh", err)
	}
	return read()
}

func (x contests) find(ctx context.Context, id int) (cf.Contest, error) {
	for _, fresh := range []bool{false, true} {
		all, err := x.known(ctx, fresh)
		if err != nil {
			return cf.Contest{}, err
		}
		if i := slices.IndexFunc(all, func(c cf.Contest) bool { return c.ID == id }); i >= 0 {
			return all[i], nil
		}
	}
	return cf.Contest{}, contestError("there is no Codeforces contest %d in the list", id)
}

// free refuses to start over a session that is still going. One that has run out is ended first.
func (x contests) free() error {
	cur, err := x.store.Session()
	if err != nil {
		return problemError("store", err)
	}
	if cur == nil {
		return nil
	}
	if !cur.Over(x.now()) {
		return contestError("%s is still running: end it first", cur.Name)
	}
	_, err = x.end(context.Background())
	return err
}

// start replays a finished contest, or joins a running or upcoming one live.
func (x contests) start(ctx context.Context, id int, replay string) (apiSession, error) {
	if err := x.free(); err != nil {
		return apiSession{}, err
	}
	c, err := x.find(ctx, id)
	if err != nil {
		return apiSession{}, err
	}
	now := x.now()
	s := session.Session{ContestID: c.ID, Name: c.Name, Mode: replay, Start: now.Unix()}
	if c.Finished() {
		if ps, err := x.contestProblems(ctx, id, true); err != nil {
			return apiSession{}, err
		} else if len(ps) == 0 {
			return apiSession{}, contestError("Codeforces returned no problems for contest %d", id)
		}
		if replay == session.Virtual {
			s.End = s.Start + c.Duration
		}
	} else {
		if replay == session.Practice {
			return apiSession{}, contestError("practice replays a finished contest")
		}
		if x.cfg.Handle == "" {
			return apiSession{}, contestError("set your handle first: live results come from the standings")
		}
		s.Mode, s.Start, s.End = session.Live, c.Start, c.Start+c.Duration
	}
	if err := x.store.SaveSession(s); err != nil {
		return apiSession{}, problemError("store", err)
	}
	return x.status(ctx, true)
}

type roundOptions struct {
	count, minutes, min, max int
	topic                    string
	ids                      []string
	name                     string
	start                    int64 // when it began, for a client that started it itself
}

func parseRound(args []string) (roundOptions, error) {
	o := roundOptions{}
	fs := flag.NewFlagSet("round", flag.ContinueOnError)
	fs.SetOutput(io.Discard)
	fs.IntVar(&o.count, "count", 3, "problems")
	fs.IntVar(&o.minutes, "minutes", 60, "time limit")
	fs.IntVar(&o.min, "min", 0, "lowest rating")
	fs.IntVar(&o.max, "max", 0, "highest rating")
	fs.StringVar(&o.topic, "topic", "", "a tag")
	fs.StringVar(&o.name, "name", "", "what to call it")
	fs.Int64Var(&o.start, "start", 0, "Unix time it began")
	for len(args) > 0 { // flags and problem IDs in any order
		if err := fs.Parse(args); err != nil {
			return o, usageError(err.Error())
		}
		if args = fs.Args(); len(args) > 0 {
			o.ids, args = append(o.ids, args[0]), args[1:]
		}
	}
	if o.count < 1 || o.count > 9 || len(o.ids) > 9 || o.minutes < 1 || o.minutes > 600 || o.min < 0 || o.max < 0 || o.max > 0 && o.max < o.min || len(o.name) > 200 || len(o.topic) > 100 {
		return o, usageError("expected 1 to 9 problems, 1 to 600 minutes and a rating range with --min below --max")
	}
	return o, nil
}

// round starts a timed set: the problems given, or unsolved ones from easiest to hardest.
func (x contests) round(ctx context.Context, o roundOptions) (apiSession, error) {
	if err := x.free(); err != nil {
		return apiSession{}, err
	}
	s := session.Session{Name: o.name, Mode: session.Round, Start: x.now().Unix()}
	if o.start > 0 {
		if age := s.Start - o.start; age < -5 || age > int64(o.minutes)*60 {
			return apiSession{}, usageError("that round is already over")
		}
		s.Start = o.start
	}
	s.End = s.Start + int64(o.minutes)*60
	if len(o.ids) > 0 {
		for _, id := range o.ids {
			p, err := parseTarget(id)
			if err != nil || p.ContestID == 0 {
				return apiSession{}, usageError("expected problem IDs such as 1900A or cses:1068")
			}
			if key := session.ID(p); !slices.Contains(s.Problems, key) {
				s.Problems = append(s.Problems, key)
			}
		}
	} else {
		d, err := loadData(x.store, x.cfg.Handle)
		if err != nil {
			return apiSession{}, problemError("store", err)
		}
		if s.Problems, err = pickRound(d, &o, rand.New(rand.NewSource(x.now().UnixNano()))); err != nil {
			return apiSession{}, err
		}
	}
	if s.Name == "" {
		s.Name = fmt.Sprintf("%d problems in %d minutes", len(s.Problems), o.minutes)
		if o.min > 0 {
			s.Name = fmt.Sprintf("%d problems rated %d to %d", len(s.Problems), o.min, o.max)
		}
		if o.topic != "" {
			s.Name += ", " + o.topic
		}
	}
	if err := x.store.SaveSession(s); err != nil {
		return apiSession{}, problemError("store", err)
	}
	return x.status(ctx, false)
}

// pickRound draws one problem from each step of the range, so that it gets harder like a contest.
func pickRound(d tui.Data, o *roundOptions, rng *rand.Rand) ([]string, error) {
	f := tui.PickFilter(d.Stats.Rating)
	switch {
	case o.min > 0 && o.max > 0:
		f.MinRating, f.MaxRating = o.min, o.max
	case o.min > 0:
		f.MinRating, f.MaxRating = o.min, max(o.min, f.MaxRating)
	case o.max > 0:
		f.MinRating, f.MaxRating = min(f.MinRating, o.max), o.max
	}
	o.min, o.max = f.MinRating, f.MaxRating
	if o.topic != "" {
		f.AnyOf = []string{o.topic}
	}
	status := func(p cf.Problem) store.Status { return d.Statuses[p.Code()] }
	pool := slices.DeleteFunc(slices.Clone(d.Problems), func(p cf.Problem) bool { return p.Source() != cf.SourceCF })
	out := tui.RoundPicks(pool, status, f, o.count, rng)
	if out == nil {
		return nil, contestError("there are not enough unsolved problems for this: try another range or topic, or download the problem list first")
	}
	ids := make([]string, len(out))
	for i, p := range out {
		ids[i] = session.ID(p)
	}
	return ids, nil
}

// problems are the session's own, in order.
func (x contests) problems(ctx context.Context, s session.Session, fetch bool) ([]cf.Problem, error) {
	if !s.IsRound() {
		return x.contestProblems(ctx, s.ContestID, fetch)
	}
	all, err := x.store.Problems()
	if err != nil {
		return nil, problemError("store", err)
	}
	byID := make(map[string]cf.Problem, len(s.Problems))
	for _, p := range all {
		if s.Has(p) {
			byID[session.ID(p)] = p
		}
	}
	out := make([]cf.Problem, 0, len(s.Problems))
	for _, id := range s.Problems {
		p, ok := byID[id]
		if !ok { // not in the cached list: it still has an ID and a page
			if p, err = parseTarget(id); err != nil {
				continue
			}
		}
		out = append(out, p)
	}
	return out, nil
}

// How long a download is kept before status asks Codeforces again. A big round's standings are
// many MB, as in the TUI.
const sessionPoll, sessionPollBig = time.Minute, 2 * time.Minute

type polled struct {
	Contest  int          `json:"contest"`
	Start    int64        `json:"start"`
	At       int64        `json:"at"`
	Big      bool         `json:"big"`
	Error    string       `json:"error,omitempty"`
	Standing *apiStanding `json:"standing,omitempty"`
}

const pollKey = "session_poll"

// poll refreshes what Codeforces knows of the session, at most once a minute whoever asks.
func (x contests) poll(ctx context.Context, s session.Session, online bool) polled {
	var last polled
	if raw, _ := x.store.Meta(pollKey); raw != "" {
		_ = json.Unmarshal([]byte(raw), &last)
	}
	if last.Contest != s.ContestID || last.Start != s.Start {
		last = polled{Contest: s.ContestID, Start: s.Start}
	}
	wait := sessionPoll
	if last.Big {
		wait = sessionPollBig
	}
	now := x.now()
	if !online || s.IsRound() || x.cfg.Handle == "" || !s.Started(now) || now.Sub(time.Unix(last.At, 0)) < wait {
		return last
	}
	last.At, last.Error = now.Unix(), ""
	save := func() {
		if b, err := json.Marshal(last); err == nil {
			_ = x.store.SaveMeta(pollKey, string(b))
		}
	}
	save() // claim the turn first: another surface may be asking too
	ctx, cancel := context.WithTimeout(ctx, 50*time.Second)
	defer cancel()
	if s.Mode == session.Live {
		st, err := x.client.Standings(ctx, s.ContestID, x.cfg.Handle)
		if err != nil {
			last.Error = err.Error()
		} else {
			last.Standing, last.Big = asStanding(st), st.Bytes > 8<<20
		}
	} else if _, err := refresh.Submissions(ctx, x.store, x.client, x.cfg.Handle); err != nil {
		last.Error = err.Error()
	}
	save()
	return last
}

func asStanding(st *cf.Standing) *apiStanding {
	out := &apiStanding{Score: tui.StandingScore(st), Total: st.Total, Rows: []apiStandingRow{}, Results: map[string]standingCell{}}
	seen := 0
	for _, rows := range [][]cf.StandingRow{st.Top, st.Near} {
		for _, r := range rows {
			if r.Rank <= seen {
				continue
			}
			seen = r.Rank
			out.Rows = append(out.Rows, apiStandingRow{r.Rank, r.Handle, r.Points})
		}
	}
	if st.Row == nil {
		return out
	}
	out.Found, out.Rank = true, st.Row.Rank
	for i, p := range st.Problems {
		if i >= len(st.Row.Results) {
			break
		}
		r := st.Row.Results[i]
		c := standingCell{Solved: r.Solved(), Wrong: r.Rejected}
		if r.BestSecs != nil {
			c.Minute = int(*r.BestSecs / 60)
		}
		if c.Solved {
			c.Text = fmt.Sprintf("%.0f", r.Points)
			if st.Contest.Type == "ICPC" {
				c.Text = fmt.Sprintf("%dm", c.Minute)
			}
			if r.Type == "PRELIMINARY" {
				c.Text += "*"
			}
			if c.Wrong > 0 {
				c.Text += fmt.Sprintf(" +%d", c.Wrong)
			}
		} else if c.Wrong > 0 {
			c.Text = fmt.Sprintf("-%d", c.Wrong)
		}
		out.Results[p.Index] = c
	}
	return out
}

// scored is the local result of a session: Submissions for a contest, Test Runs for a round.
func (x contests) scored(s session.Session, ps []cf.Problem, st session.Stats) (session.Result, error) {
	if s.IsRound() {
		return session.ScoreRound(s, st), nil
	}
	subs, err := x.store.AllSubmissions()
	if err != nil {
		return session.Result{}, problemError("store", err)
	}
	keys := make([]string, len(ps))
	for i, p := range ps {
		keys[i] = s.Key(p)
	}
	return session.Score(s, keys, subs), nil
}

// status is the session as every surface shows it. online lets it ask Codeforces.
func (x contests) status(ctx context.Context, online bool) (apiSession, error) {
	s, err := x.store.Session()
	if err != nil {
		return apiSession{}, problemError("store", err)
	}
	if s == nil {
		return apiSession{}, nil
	}
	now := x.now()
	out := apiSession{Active: true, Mode: s.Mode, Name: s.Name, Contest: s.ContestID, Start: s.Start, End: s.End, Now: now.Unix(), Over: s.Over(now)}
	if !s.IsRound() {
		out.URL = fmt.Sprintf("%s/contest/%d", cf.BaseURL, s.ContestID)
	}
	poll := x.poll(ctx, *s, online)
	out.Standing, out.Note = poll.Standing, poll.Error
	ps, err := x.problems(ctx, *s, online && s.Started(now))
	if err != nil {
		if s.Mode != session.Live { // a live list can be late; the clock still counts
			return apiSession{}, err
		}
		out.Note = err.Error()
	}
	st, err := x.store.SessionStats()
	if err != nil {
		return apiSession{}, problemError("store", err)
	}
	res, err := x.scored(*s, ps, st)
	if err != nil {
		return apiSession{}, err
	}
	out.Score, out.Solved, out.Penalty = s.Score(res), res.Solved, res.Penalty
	if s.Mode == session.Live && out.Standing != nil {
		out.Score, out.Solved = out.Standing.Score, 0
	}
	rows := map[string]session.Row{}
	for _, r := range res.Rows {
		rows[r.Index] = r
	}
	for i, p := range ps {
		key := s.Key(p)
		r := rows[key]
		cell := standingCell{Solved: r.Solved, Minute: r.Minute, Wrong: r.Wrong, Text: rowText(r)}
		if s.Mode == session.Live && out.Standing != nil && out.Standing.Found {
			if cell = out.Standing.Results[p.Index]; cell.Solved {
				out.Solved++
			}
		}
		status := "unsolved"
		if cell.Solved {
			status = "solved"
		} else if cell.Wrong > 0 {
			status = "attempted"
		}
		p.Live = s.Mode == session.Live
		label := p.Index
		if s.IsRound() {
			label = session.Letter(i)
		} else {
			p.Rating, p.Tags = 0, nil
		}
		row := apiSessionProblem{apiProblem: asProblem(p, status), Label: label, Result: cell.Text, Minute: cell.Minute, Wrong: cell.Wrong}
		if ps := st[key]; ps != nil {
			row.Runs, row.Green, row.Seconds, row.Passed = ps.Runs, ps.Green, ps.Seconds, ps.Passed
		}
		out.Problems = append(out.Problems, row)
	}
	return out, nil
}

func rowText(r session.Row) string {
	switch {
	case r.Solved && r.Wrong > 0:
		return fmt.Sprintf("%dm +%d", r.Minute, r.Wrong)
	case r.Solved:
		return fmt.Sprintf("%dm", r.Minute)
	case r.Wrong > 0:
		return fmt.Sprintf("-%d", r.Wrong)
	}
	return ""
}

// end writes the report and forgets the session.
func (x contests) end(ctx context.Context) (apiSession, error) {
	s, err := x.store.Session()
	if err != nil {
		return apiSession{}, problemError("store", err)
	}
	if s == nil {
		return apiSession{}, contestError("no contest or round is running")
	}
	out, err := x.status(ctx, true)
	if err != nil {
		return apiSession{}, err
	}
	ps, err := x.problems(ctx, *s, false)
	if err != nil {
		return apiSession{}, err
	}
	st, err := x.store.SessionStats()
	if err != nil {
		return apiSession{}, problemError("store", err)
	}
	res, err := x.scored(*s, ps, st)
	if err != nil {
		return apiSession{}, err
	}
	rows := make([]session.Problem, len(ps))
	for i, p := range ps {
		rows[i] = session.Problem{Key: s.Key(p), Index: p.Index, Name: p.Name, URL: p.URL()}
		if s.IsRound() {
			rows[i].Index = session.Letter(i)
		}
	}
	if s.Started(x.now()) { // a live contest left before it began has nothing to report
		out.Report, err = saveReport(reportDir(x.cfg, *s), *s, session.Report(*s, rows, res, st, out.Score, x.now()))
		if err != nil {
			return apiSession{}, contestError("report not saved: %w", err)
		}
	}
	if err := x.store.EndSession(); err != nil {
		return apiSession{}, problemError("store", err)
	}
	out.Active = false
	return out, nil
}

func reportDir(cfg config.Config, s session.Session) string {
	ws := workspace.New(cfg.Workspace)
	if s.IsRound() {
		return filepath.Join(ws.Root, "rounds")
	}
	return ws.Dir(s.ContestID, "")
}

// recordRun counts a finished full Test Run towards the running session. It is supplemental: a
// store error must not change a test's outcome.
func recordRun(s *store.Store, ref workspace.Ref, green bool, now time.Time) {
	cur, err := s.Session()
	p := cf.Problem{ContestID: ref.Contest, Index: ref.Index}
	if err != nil || cur == nil || !cur.Running(now) || !cur.Has(p) {
		return
	}
	_ = s.UpdateSessionStats(func(st session.Stats) {
		st.Ran(cur.Key(p), green, now)
		if ps := st.Of(cur.Key(p)); ps.FirstOpen == 0 {
			ps.FirstOpen = now.Unix()
		}
	})
}

// pass marks a round's problem as passed by its solver, for one the tests here cannot judge.
func (x contests) pass(ctx context.Context, args []string) (apiSession, error) {
	undo := len(args) == 2 && args[1] == "--undo"
	if len(args) != 1 && !undo {
		return apiSession{}, usageError("expected a problem ID")
	}
	s, err := x.store.Session()
	if err != nil {
		return apiSession{}, problemError("store", err)
	}
	p, err := parseTarget(args[0])
	if err != nil || s == nil || !s.IsRound() || !s.Has(p) {
		return apiSession{}, contestError("that problem is not in a running round")
	}
	now := x.now()
	if !s.Running(now) {
		return apiSession{}, contestError("the round is over")
	}
	err = x.store.UpdateSessionStats(func(st session.Stats) {
		ps := st.Of(s.Key(p))
		if undo {
			ps.Passed = 0
		} else if ps.Passed == 0 {
			ps.Passed = now.Unix()
		}
	})
	if err != nil {
		return apiSession{}, problemError("store", err)
	}
	return x.status(ctx, false)
}

// apiContestAction serves `api contest` and `api round`.
func (x contests) action(ctx context.Context, kind string, args []string) (apiSession, error) {
	op := ""
	if len(args) > 0 {
		op, args = args[0], args[1:]
	}
	switch {
	case op == "status" && len(args) <= 1 && (len(args) == 0 || args[0] == "--refresh"):
		return x.status(ctx, len(args) == 1)
	case op == "end" && len(args) == 0:
		if s, err := x.store.Session(); err == nil && s != nil && s.IsRound() != (kind == "round") {
			return apiSession{}, contestError("%s is running: end it with %s end", s.Name, map[bool]string{true: "round", false: "contest"}[s.IsRound()])
		}
		return x.end(ctx)
	case op == "pass" && kind == "round":
		return x.pass(ctx, args)
	case op == "start" && kind == "round":
		o, err := parseRound(args)
		if err != nil {
			return apiSession{}, err
		}
		return x.round(ctx, o)
	case op == "start":
		mode := session.Virtual
		if i := slices.Index(args, "--practice"); i >= 0 {
			mode, args = session.Practice, slices.Delete(slices.Clone(args), i, i+1)
		}
		if len(args) == 1 {
			if id, err := strconv.Atoi(args[0]); err == nil && id > 0 {
				return x.start(ctx, id, mode)
			}
		}
		return apiSession{}, usageError("expected a contest ID, such as 1900")
	}
	return apiSession{}, usageError("expected status [--refresh], start or end")
}

// runContest is `verd contest` and `verd round` for people.
func runContest(out io.Writer, path string, args []string) error {
	kind, rest := args[0], args[1:]
	cfg, err := loadConfig(path)
	if err != nil {
		return err
	}
	s, err := openStore()
	if err != nil {
		return err
	}
	defer s.Close()
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt)
	defer cancel()
	x := contests{cfg, s, apiClient(), time.Now}
	if len(rest) > 0 && rest[0] == "list" && kind == "contest" {
		return x.printList(ctx, out, rest[1:])
	}
	if len(rest) == 0 {
		rest = []string{"status", "--refresh"}
	}
	r, err := x.action(ctx, kind, rest)
	if err != nil {
		return contestExit(kind, err)
	}
	printSession(out, r, time.Now())
	return nil
}

func contestExit(kind string, err error) error {
	var e *apiError
	if !errors.As(err, &e) {
		return err
	}
	if e.Code == "invalid_arguments" {
		usage := "verd contest [status | list [WORDS] | start ID [--practice] | end]"
		if kind == "round" {
			usage = "verd round [status | start [--count N] [--minutes N] [--min R] [--max R] [--topic TAG] [ID...] | pass ID | end]"
		}
		return &exitError{2, e.Message + "\nusage: " + usage}
	}
	return &exitError{1, e.Message}
}

func (x contests) printList(ctx context.Context, out io.Writer, args []string) error {
	flags, words := []string{"--refresh", "--limit", "20"}, []string{}
	for _, a := range args {
		if w, ok := strings.CutPrefix(a, "--"); ok {
			flags = append(flags, "--when", w)
		} else {
			words = append(words, a)
		}
	}
	page, err := x.list(ctx, append(flags, "--query", strings.Join(words, " ")))
	if err != nil {
		return contestExit("contest", err)
	}
	for _, c := range page.Contests {
		at := "-"
		if c.Start > 0 {
			at = time.Unix(c.Start, 0).Format("2006-01-02 15:04")
		}
		solved := "-"
		if c.Problems > 0 {
			solved = fmt.Sprintf("%d/%d", c.Solved, c.Problems)
		}
		fmt.Fprintf(out, "%5d  %-8s  %s  %7s  %5s  %s\n", c.ID, c.Phase, at, session.Clock(time.Duration(c.Duration) * time.Second)[:4], solved, renderText(c.Name))
	}
	if page.Total > len(page.Contests) {
		fmt.Fprintf(out, "%d more: add words of the name, --upcoming, --running or --past\n", page.Total-len(page.Contests))
	}
	return nil
}

func printSession(out io.Writer, r apiSession, now time.Time) {
	if !r.Active && r.Report == "" && r.Mode == "" {
		fmt.Fprintln(out, "nothing is running: verd contest start ID, or verd round start")
		return
	}
	s := session.Session{Mode: r.Mode, Start: r.Start, End: r.End}
	fmt.Fprintln(out, renderText(r.Name))
	switch {
	case !r.Active:
		fmt.Fprintln(out, "ended  "+r.Score)
	case r.Over:
		fmt.Fprintln(out, "time is up  "+r.Score)
	default:
		fmt.Fprintln(out, s.Line(r.Score, now))
	}
	mark := map[string]string{"solved": "✓", "attempted": "·"}
	for _, p := range r.Problems {
		fmt.Fprintf(out, "  %1s %-3s %-10s %-10s %s\n", mark[p.Status], p.Label, p.ID, p.Result, renderText(p.Name))
	}
	if r.Standing != nil && r.Standing.Found {
		for _, row := range r.Standing.Rows {
			me := " "
			if row.Rank == r.Standing.Rank {
				me = ">"
			}
			fmt.Fprintf(out, " %s%6d  %-24s %.0f\n", me, row.Rank, renderText(row.Handle), row.Points)
		}
	}
	if r.Note != "" {
		fmt.Fprintln(out, "not refreshed: "+renderText(r.Note))
	}
	if r.Report != "" {
		fmt.Fprintln(out, "report: "+r.Report)
	}
}
