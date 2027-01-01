package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/session"
	"github.com/moneytosms/verd/internal/store"
	"github.com/moneytosms/verd/internal/workspace"
)

func testContests(t *testing.T, h http.HandlerFunc) (*contests, *time.Time) {
	t.Helper()
	srv := httptest.NewServer(h)
	t.Cleanup(srv.Close)
	s, err := store.Open(filepath.Join(t.TempDir(), "v.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { s.Close() })
	now := time.Unix(1_700_000_000, 0)
	client := cf.New(srv.URL)
	client.Interval = 0
	cfg := config.Default()
	cfg.Workspace, cfg.Handle = t.TempDir(), "me"
	must := func(err error) {
		if err != nil {
			t.Helper()
			t.Fatal(err)
		}
	}
	must(s.AddProblems([]cf.Problem{
		{ContestID: 1900, Index: "A", Name: "One", Rating: 800, Tags: []string{"dp"}, SolvedCount: 9},
		{ContestID: 1900, Index: "B", Name: "Two", Rating: 1200, Tags: []string{"dp"}},
		{ContestID: 1800, Index: "A", Name: "Three", Rating: 1000, Tags: []string{"math"}},
		{ContestID: 1068, Index: "cses", Name: "Weird"},
	}))
	must(s.SaveContests([]cf.Contest{
		{ID: 1900, Name: "Old Round", Phase: "FINISHED", Start: 1_600_000_000, Duration: 7200, Type: "CF"},
		{ID: 1800, Name: "Older Round", Phase: "FINISHED", Start: 1_500_000_000, Duration: 7200, Type: "CF"},
		{ID: 2000, Name: "Now Round", Phase: "CODING", Start: now.Unix() - 600, Duration: 7200, Type: "ICPC"},
		{ID: 2002, Name: "Later Round", Phase: "BEFORE", Start: now.Unix() + 9000, Duration: 7200, Type: "CF"},
		{ID: 2001, Name: "Soon Round", Phase: "BEFORE", Start: now.Unix() + 3600, Duration: 7200, Type: "CF"},
	}, now))
	x := &contests{cfg, s, client, nil}
	x.now = func() time.Time { return now }
	return x, &now
}

func solved(id int64, contest int, index string, at int64, verdict string) cf.Submission {
	s := cf.Submission{ID: id, Created: at, Verdict: verdict}
	s.Problem.ContestID, s.Problem.Index = contest, index
	return s
}

func TestContestList(t *testing.T) {
	x, _ := testContests(t, func(w http.ResponseWriter, r *http.Request) { t.Error("offline", r.URL) })
	x.store.SaveSubmissions([]cf.Submission{solved(1, 1900, "A", 1, "OK")})
	page, err := x.list(context.Background(), nil)
	if err != nil {
		t.Fatal(err)
	}
	var got []string
	for _, c := range page.Contests {
		got = append(got, fmt.Sprint(c.ID, " ", c.Phase))
	}
	if strings.Join(got, " ") != "2000 running 2001 upcoming 2002 upcoming 1900 past 1800 past" {
		t.Fatal(got)
	}
	if c := page.Contests[3]; c.Solved != 1 || c.Problems != 2 {
		t.Fatal(c)
	}
	page, err = x.list(context.Background(), []string{"--query", "old round", "--when", "past", "--limit", "1", "--offset", "1"})
	if err != nil || page.Total != 2 || len(page.Contests) != 1 || page.Contests[0].ID != 1800 {
		t.Fatal(page, err)
	}
	for _, bad := range [][]string{{"--when", "soon"}, {"--limit", "0"}, {"extra"}} {
		if _, err := x.list(context.Background(), bad); err == nil {
			t.Fatal(bad)
		}
	}
}

func TestVirtualContestHidesScoresAndReports(t *testing.T) {
	var submissions atomic.Value
	submissions.Store([]string{})
	var asked atomic.Int32
	x, now := testContests(t, func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/user.status" {
			t.Error(r.URL)
		}
		asked.Add(1)
		fmt.Fprintf(w, `{"status":"OK","result":[%s]}`, strings.Join(submissions.Load().([]string), ","))
	})
	ctx := context.Background()
	x.store.SaveSubmissions([]cf.Submission{solved(1, 1900, "A", now.Unix()-99999, "OK")})
	s, err := x.action(ctx, "contest", []string{"start", "1900"})
	if err != nil {
		t.Fatal(err)
	}
	if s.Mode != "virtual" || s.End != now.Unix()+7200 || len(s.Problems) != 2 || s.Problems[0].Status != "unsolved" || s.Problems[0].Rating != 0 || len(s.Problems[0].Tags) != 0 {
		t.Fatalf("%+v", s)
	}
	hide, err := hidden(x.store)
	if err != nil {
		t.Fatal(err)
	}
	cat, err := apiCatalog(ctx, x.store, hide)
	if err != nil || strings.Contains(string(cat), `"One",800`) || !strings.Contains(string(cat), `"Three",1000`) {
		t.Fatal(string(cat), err)
	}
	list, err := apiList(ctx, x.cfg, x.store, hide, nil)
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range list.Problems {
		if p.ID == "1900A" && (p.Rating != 0 || p.Status != "unsolved") {
			t.Fatal("an old result shows during the contest", p)
		}
	}
	if _, err := x.action(ctx, "contest", []string{"start", "1800"}); err == nil || !strings.Contains(err.Error(), "still running") {
		t.Fatal(err)
	}
	if _, err := x.action(ctx, "round", []string{"end"}); err == nil || !strings.Contains(err.Error(), "contest end") {
		t.Fatal(err)
	}

	// Asked for once a minute, whoever asks.
	was := asked.Load()
	submissions.Store([]string{fmt.Sprintf(`{"id":9,"creationTimeSeconds":%d,"verdict":"OK","problem":{"contestId":1900,"index":"B"}}`, now.Unix()+600)})
	*now = now.Add(11 * time.Minute)
	for range 3 {
		if s, err = x.status(ctx, true); err != nil {
			t.Fatal(err)
		}
	}
	if asked.Load() != was+1 || s.Solved != 1 || s.Problems[1].Result != "10m" || s.Problems[1].Status != "solved" || s.Score != "solved 1/2  penalty 10" {
		t.Fatalf("%d %+v", asked.Load()-was, s)
	}
	recordRun(x.store, refOf(1900, "A"), false, *now)
	recordRun(x.store, refOf(1800, "A"), false, *now) // not in it
	end, err := x.action(ctx, "contest", []string{"end"})
	if err != nil || end.Active || filepath.Dir(end.Report) != filepath.Join(x.cfg.Workspace, "1900") {
		t.Fatal(end, err)
	}
	md, _ := os.ReadFile(end.Report)
	if !strings.Contains(string(md), "| B Two | solved at 10m") || !strings.Contains(string(md), "1 (0 passing)") {
		t.Fatal(string(md))
	}
	if s, _ := x.status(ctx, true); s.Active {
		t.Fatal(s)
	}
}

func refOf(contest int, index string) workspace.Ref {
	return workspace.Ref{Contest: contest, Index: index}
}

func TestLiveContest(t *testing.T) {
	var fail atomic.Bool
	x, now := testContests(t, func(w http.ResponseWriter, r *http.Request) {
		if fail.Load() {
			w.WriteHeader(503)
			return
		}
		fmt.Fprint(w, `{"status":"OK","result":{"contest":{"id":2000,"name":"Now Round","type":"ICPC","phase":"CODING"},
			"problems":[{"contestId":2000,"index":"A","name":"Live A"},{"contestId":2000,"index":"B","name":"Live B"}],
			"rows":[{"party":{"members":[{"handle":"top"}]},"rank":1,"points":2,"problemResults":[{"points":1,"rejectedAttemptCount":0,"bestSubmissionTimeSeconds":60},{"points":1,"rejectedAttemptCount":0,"bestSubmissionTimeSeconds":120}]},
			{"party":{"members":[{"handle":"me"}]},"rank":2,"points":1,"problemResults":[{"points":1,"rejectedAttemptCount":2,"bestSubmissionTimeSeconds":300},{"points":0,"rejectedAttemptCount":1}]}]}}`)
	})
	ctx := context.Background()
	s, err := x.start(ctx, 2000, session.Virtual)
	if err != nil {
		t.Fatal(err)
	}
	if s.Mode != "live" || s.Start != now.Unix()-600 || s.Standing == nil || s.Standing.Rank != 2 || len(s.Standing.Rows) != 2 || s.Solved != 1 {
		t.Fatalf("%+v %+v", s, s.Standing)
	}
	if len(s.Problems) != 2 || s.Problems[0].Result != "5m +2" || s.Problems[1].Result != "-1" || !strings.Contains(s.Problems[0].URL, "/contest/2000/") {
		t.Fatalf("%+v", s.Problems)
	}
	fail.Store(true)
	*now = now.Add(5 * time.Minute)
	if s, err = x.status(ctx, true); err != nil || s.Note == "" || s.Standing == nil {
		t.Fatalf("an outage keeps the last standings: %+v %v", s, err)
	}
	x.store.EndSession()
	if _, err := x.start(ctx, 2001, session.Practice); err == nil {
		t.Fatal("practice needs a finished contest")
	}
	x.cfg.Handle = ""
	if _, err := x.start(ctx, 2001, session.Virtual); err == nil || !strings.Contains(err.Error(), "handle") {
		t.Fatal(err)
	}
}

func TestRound(t *testing.T) {
	x, now := testContests(t, func(w http.ResponseWriter, r *http.Request) { t.Error("offline", r.URL) })
	ctx := context.Background()
	s, err := x.action(ctx, "round", []string{"start", "1900A", "CSES1068", "--minutes", "30", "1800a"})
	if err != nil {
		t.Fatal(err)
	}
	if s.Mode != "round" || s.End-s.Start != 1800 || len(s.Problems) != 3 || s.Problems[1].ID != "cses:1068" || s.Problems[1].Label != "B" || s.Problems[0].Rating != 800 {
		t.Fatalf("%+v", s)
	}
	if h, _ := hidden(x.store); h.session != nil {
		t.Fatal("a round hides nothing")
	}
	*now = now.Add(5 * time.Minute)
	recordRun(x.store, refOf(1068, "cses"), false, *now)
	recordRun(x.store, refOf(1068, "cses"), true, *now)
	recordRun(x.store, refOf(1068, "cses"), false, *now) // after passing it is free
	if s, err = x.action(ctx, "round", []string{"pass", "1900A"}); err != nil {
		t.Fatal(err)
	}
	if s.Solved != 2 || s.Penalty != 5+5+20 || s.Problems[1].Result != "5m +1" || s.Problems[1].Passed != now.Unix() {
		t.Fatalf("%+v", s)
	}
	if s, _ = x.action(ctx, "round", []string{"pass", "1900A", "--undo"}); s.Solved != 1 {
		t.Fatalf("%+v", s)
	}
	*now = now.Add(time.Hour)
	recordRun(x.store, refOf(1800, "A"), true, *now)
	if s, _ = x.status(ctx, false); !s.Over || s.Solved != 1 {
		t.Fatalf("a run after the end counts: %+v", s)
	}
	// Starting another one puts the finished one away, with its report.
	if _, err = x.action(ctx, "round", []string{"start", "--count", "2", "--min", "800", "--max", "1200"}); err != nil {
		t.Fatal(err)
	}
	if got, _ := filepath.Glob(filepath.Join(x.cfg.Workspace, "rounds", "*.md")); len(got) != 1 {
		t.Fatal(got)
	}
	s, _ = x.status(ctx, false)
	if len(s.Problems) != 2 || s.Problems[0].Rating > s.Problems[1].Rating {
		t.Fatalf("%+v", s.Problems)
	}
	x.store.EndSession()
	for _, bad := range [][]string{{"start", "--count", "9"}, {"start", "nonsense"}, {"start", "--minutes", "0"}, {"start", "1900A", "--start", "5"}, {"end"}, {"pass", "1900A"}, {"other"}} {
		if _, err := x.action(ctx, "round", bad); err == nil {
			t.Fatal(bad)
		}
	}
}

func TestContestCommands(t *testing.T) {
	isolatedAPI(t)
	var out bytes.Buffer
	if err := run([]string{"round"}, &out); err != nil || !strings.Contains(out.String(), "nothing is running") {
		t.Fatal(out.String(), err)
	}
	out.Reset()
	if err := run([]string{"round", "start", "1900A", "cses:1068", "--minutes", "30"}, &out); err != nil || !strings.Contains(out.String(), "left  passed 0/2") || !strings.Contains(out.String(), "B   cses:1068") {
		t.Fatal(out.String(), err)
	}
	var s apiSession
	expectAPI(t, 0, "", &s, "contest", "status")
	if !s.Active || len(s.Problems) != 2 {
		b, _ := json.Marshal(s)
		t.Fatal(string(b))
	}
	expectAPI(t, 2, "session", nil, "contest", "end")
	expectAPI(t, 2, "invalid_arguments", nil, "contest", "start", "abc")
	out.Reset()
	if err := run([]string{"round", "end"}, &out); err != nil || !strings.Contains(out.String(), "report: ") {
		t.Fatal(out.String(), err)
	}
	out.Reset()
	if err := run([]string{"stats"}, &out); err != nil || strings.Contains(out.String(), "\x1b") || !strings.Contains(out.String(), "No Submissions cached yet") {
		t.Fatal(out.String(), err)
	}
}
