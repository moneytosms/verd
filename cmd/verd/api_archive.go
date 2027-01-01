package main

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/refresh"
	"github.com/moneytosms/verd/internal/stats"
	"github.com/moneytosms/verd/internal/store"
)

// apiCatalog encodes the whole archive by hand: 12,000 rows through reflection
// (and a second validating pass for the envelope) cost more than the query.
//
//	{revision, tags, rows: [[id, source, name, rating, [tag...], status, solved, url]]}
//
// url is "" when it is the Codeforces problemset URL of the ID.
func apiCatalog(ctx context.Context, s *store.Store, hide blind) (json.RawMessage, error) {
	tags := []string{}
	tagIndex := map[string]int{}
	lists := map[string]string{} // stored tags -> encoded indexes
	rows := make([]byte, 0, 1<<20)
	err := s.Archive(ctx, func(a store.ArchiveRow) error {
		if hide.contest(a.Problem) {
			a.Status = hide.status(a.Problem)
			a.Problem.Rating, a.Problem.SolvedCount, a.Tags = 0, 0, "[]"
		}
		list, ok := lists[a.Tags]
		if !ok {
			names, err := store.Tags(a.Tags)
			if err != nil {
				return err
			}
			b := []byte{'['}
			for i, name := range names {
				n, seen := tagIndex[name]
				if !seen {
					n = len(tags)
					tags, tagIndex[name] = append(tags, name), n
				}
				if i > 0 {
					b = append(b, ',')
				}
				b = strconv.AppendInt(b, int64(n), 10)
			}
			list = string(append(b, ']'))
			lists[a.Tags] = list
		}
		p := a.Problem
		var id, source, url string
		if p.Index != cf.SourceCSES && p.ContestID > 0 && plainIndex(p.Index) {
			id, source = strconv.Itoa(p.ContestID)+p.Index, cf.SourceCF
			if p.Live {
				url = p.URL()
			}
		} else { // CSES (its URL has no form the client derives), lesson or odd index
			x := asProblem(p, "")
			id, source, url = x.ID, x.Source, x.URL
		}
		if len(rows) > 0 {
			rows = append(rows, ',')
		}
		rows = appendString(append(rows, '['), id)
		rows = appendString(append(rows, ','), source)
		rows = appendString(append(rows, ','), p.Name)
		rows = strconv.AppendInt(append(rows, ','), int64(p.Rating), 10)
		rows = append(append(rows, ','), list...)
		rows = strconv.AppendInt(append(rows, ','), int64(a.Status), 10)
		rows = strconv.AppendInt(append(rows, ','), int64(p.SolvedCount), 10)
		rows = append(appendString(append(rows, ','), url), ']')
		return nil
	})
	if err != nil {
		return nil, problemError("store", err)
	}
	names, err := json.Marshal(tags)
	if err != nil {
		return nil, err
	}
	sum := sha256.New()
	sum.Write(names)
	sum.Write(rows)
	out := fmt.Appendf(make([]byte, 0, len(rows)+len(names)+64), `{"revision":"%x","tags":%s,"rows":[`, sum.Sum(nil)[:8], names)
	return append(append(out, rows...), "]}"...), nil
}

func plainIndex(s string) bool {
	if s == "" || s[0] < 'A' || s[0] > 'Z' {
		return false
	}
	for i := 1; i < len(s); i++ {
		if c := s[i]; (c < 'A' || c > 'Z') && (c < '0' || c > '9') {
			return false
		}
	}
	return true
}

func appendString(b []byte, s string) []byte {
	for i := 0; i < len(s); i++ {
		if c := s[i]; c < 0x20 || c == '"' || c == '\\' || c >= utf8.RuneSelf {
			quoted, _ := json.Marshal(s) // cannot fail for a string
			return append(b, quoted...)
		}
	}
	return append(append(append(b, '"'), s...), '"')
}

type apiRating struct {
	Contest int   `json:"contest"`
	Rating  int   `json:"rating"`
	Delta   int   `json:"delta"`
	At      int64 `json:"at"`
}
type apiBucket struct {
	Rating int `json:"rating"`
	Count  int `json:"count"`
}
type apiTag struct {
	Tag          string  `json:"tag"`
	Solved       int     `json:"solved"`
	InBand       int     `json:"in_band"`
	SolvedInBand int     `json:"solved_in_band"`
	Coverage     float64 `json:"coverage"`
	FirstTry     float64 `json:"first_try"`
}
type apiUnsolved struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	URL      string `json:"url"`
	Attempts int    `json:"attempts"`
	Last     int64  `json:"last"`
}
type apiInsightsResult struct {
	Handle      string         `json:"handle"`
	Rating      int            `json:"rating"`
	MaxRating   int            `json:"max_rating"`
	Rank        string         `json:"rank"`
	Streak      int            `json:"streak"`
	MaxStreak   int            `json:"max_streak"`
	Solved      int            `json:"solved"`
	Attempted   int            `json:"attempted"`
	Submissions int            `json:"submissions"`
	ACRate      float64        `json:"ac_rate"`
	History     []apiRating    `json:"history"`
	Days        map[string]int `json:"days"`
	ByRating    []apiBucket    `json:"by_rating"`
	Verdicts    map[string]int `json:"verdicts"`
	Tags        []apiTag       `json:"tags"`
	Strengths   []string       `json:"strengths"`
	Weaknesses  []string       `json:"weaknesses"`
	Band        [2]int         `json:"band"`
	Unsolved    []apiUnsolved  `json:"unsolved"`
	SyncedAt    int64          `json:"synced_at"`
	// The language most of the latest submissions are written in, as a config name; "" when unknown.
	Lang string `json:"lang"`
}

// usualLang reads the judge's names ("C++20 (GCC 13-64)", "PyPy 3-64") of the last hundred submissions.
func usualLang(subs []cf.Submission) string {
	latest, count, best := subs[max(0, len(subs)-100):], map[string]int{}, ""
	for _, s := range latest {
		name := strings.ToLower(s.Language)
		for _, l := range [][2]string{{"c++", "cpp"}, {"clang++", "cpp"}, {"py", "python"}, {"rust", "rust"}, {"kotlin", "kotlin"}, {"javascript", ""}, {"java", "java"}, {"go", "go"}, {"gnu c", "c"}} {
			if strings.Contains(name, l[0]) {
				if l[1] != "" {
					count[l[1]]++
				}
				break
			}
		}
	}
	for l, n := range count {
		if best == "" || n > count[best] || n == count[best] && l < best {
			best = l
		}
	}
	return best
}

func apiInsights(cfg config.Config, s *store.Store, now time.Time) (apiInsightsResult, error) {
	var r apiInsightsResult
	problems, err := s.Problems()
	if err != nil {
		return r, problemError("store", err)
	}
	subs, err := s.AllSubmissions()
	if err != nil {
		return r, problemError("store", err)
	}
	rating, err := s.Rating()
	if err != nil {
		return r, problemError("store", err)
	}
	synced, err := s.HistorySyncedAt()
	if err != nil {
		return r, problemError("store", err)
	}
	// As the TUI does: Codeforces is the leading prefix, and stats need only that.
	if i := slices.IndexFunc(problems, func(p cf.Problem) bool { return p.Source() != cf.SourceCF }); i >= 0 {
		problems = problems[:i]
	}
	st := stats.Compute(stats.Input{Problems: problems, Submissions: subs, Rating: rating, Now: now})
	r = apiInsightsResult{Handle: cfg.Handle, Rating: st.Rating, MaxRating: st.MaxRating, Rank: st.Rank,
		Streak: st.Streak, MaxStreak: st.MaxStreak, Solved: st.Solved, Attempted: st.Attempted,
		Submissions: st.Submissions, ACRate: st.ACRate, Days: map[string]int{}, Verdicts: st.Verdicts, Band: st.Band,
		History: []apiRating{}, ByRating: []apiBucket{}, Tags: []apiTag{}, Strengths: []string{}, Weaknesses: []string{}, Unsolved: []apiUnsolved{}}
	if cfg.Handle != "" {
		r.Lang = usualLang(subs)
	}
	if !synced.IsZero() {
		r.SyncedAt = synced.Unix()
	}
	for _, c := range st.RatingHistory {
		r.History = append(r.History, apiRating{c.ContestID, c.NewRating, c.NewRating - c.OldRating, c.At})
	}
	first := now.AddDate(0, 0, -370).Format(time.DateOnly)
	for day, n := range st.Days {
		if day >= first {
			r.Days[day] = n
		}
	}
	for bucket, n := range st.SolvedByRating {
		r.ByRating = append(r.ByRating, apiBucket{bucket, n})
	}
	slices.SortFunc(r.ByRating, func(a, b apiBucket) int { return a.Rating - b.Rating })
	for _, t := range st.Tags {
		r.Tags = append(r.Tags, apiTag{t.Tag, t.Solved, t.InBand, t.SolvedInBand, t.Coverage, t.FirstTryRate})
	}
	for _, t := range st.Strengths {
		r.Strengths = append(r.Strengths, t.Tag)
	}
	for _, t := range st.Weaknesses {
		r.Weaknesses = append(r.Weaknesses, t.Tag)
	}
	for _, u := range st.Unsolved[:min(20, len(st.Unsolved))] {
		p := asProblem(cf.Problem{ContestID: u.ContestID, Index: u.Index}, "")
		r.Unsolved = append(r.Unsolved, apiUnsolved{p.ID, u.Name, p.URL, u.Attempts, u.Last.Unix()})
	}
	return r, nil
}

type apiMarkResult struct {
	ID     string `json:"id"`
	Status string `json:"status"`
}

func apiMark(ctx context.Context, s *store.Store, args []string) (apiMarkResult, error) {
	var r apiMarkResult
	if len(args) != 2 || args[1] != "solved" && args[1] != "clear" {
		return r, usageError("expected ID and solved or clear")
	}
	p, err := parseTarget(args[0])
	if err != nil {
		return r, usageError("expected 1900A, cses:1068, 0First or an official problem URL")
	}
	if err := s.SetMark(p.ContestID, p.Index, args[1] == "solved"); err != nil {
		return r, problemError("store", err)
	}
	r.ID = asProblem(p, "").ID
	if r.Status, err = s.Standing(ctx, p.ContestID, p.Index); err != nil {
		return r, problemError("store", err)
	}
	return r, nil
}

var apiHandle = regexp.MustCompile(`^[A-Za-z0-9_.-]{1,24}$`)

func apiAccount(path string, args []string) (map[string]string, error) {
	if len(args) != 1 || args[0] != "" && !apiHandle.MatchString(args[0]) {
		return nil, usageError(`expected a handle of up to 24 letters, digits, "_", "." or "-", or "" to clear`)
	}
	if err := config.Set(path, "handle", args[0]); err != nil {
		return nil, problemError("config", err)
	}
	return map[string]string{"handle": args[0]}, nil
}

type apiSyncResult struct {
	Handle      string `json:"handle"`
	Submissions int    `json:"submissions"` // newly stored
	Rating      int    `json:"rating"`      // current, 0 if unrated
}

// apiClient is the Codeforces client; tests point it at a local server.
var apiClient = func() *cf.Client { return cf.New(cf.BaseURL) }

func apiSync(ctx context.Context, cfg config.Config, s *store.Store, args []string) (apiSyncResult, error) {
	r := apiSyncResult{Handle: strings.TrimSpace(cfg.Handle)}
	if len(args) != 0 {
		return r, usageError("sync takes no arguments")
	}
	if !apiHandle.MatchString(r.Handle) {
		return r, problemError("account", errors.New("set your Codeforces handle first"))
	}
	ctx, cancel := context.WithTimeout(ctx, 55*time.Second)
	defer cancel()
	c := apiClient()
	// Rating first: it rejects an unknown handle before any cached history is dropped.
	// An explicit sync always refetches it, whatever its age.
	history, err := c.UserRating(ctx, r.Handle)
	if err != nil {
		return r, problemError("refresh", err)
	}
	if err = s.UseHistory(r.Handle); err != nil {
		return r, problemError("store", err)
	}
	now := time.Now()
	if err = s.SaveRating(history, now); err != nil {
		return r, problemError("store", err)
	}
	if len(history) > 0 {
		r.Rating = history[len(history)-1].NewRating
	}
	if r.Submissions, err = refresh.Submissions(ctx, s, c, r.Handle); err != nil {
		return r, problemError("refresh", err)
	}
	if err = s.SetHistorySynced(now); err != nil {
		return r, problemError("store", err)
	}
	return r, nil
}
