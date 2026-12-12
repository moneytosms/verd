package tui

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/refresh"
	"github.com/moneytosms/verd/internal/session"
	"github.com/moneytosms/verd/internal/store"
)

// Exercise the actual Enter handler, JSON client, persistence and cache reload.
// A cold-cache round may still have the BEFORE phase minutes after kickoff.
func TestLiveContestKickoffAndStatement(t *testing.T) {
	now := time.Unix(1000, 0)
	c := cf.Contest{ID: 7, Phase: "BEFORE", Name: "Aurora", Start: 1010, Duration: 7200}
	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err := db.SaveContests([]cf.Contest{c}, now); err != nil {
		t.Fatal(err)
	}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/contest.standings" || r.URL.RawQuery != "contestId=7" {
			t.Errorf("unexpected request %s", r.URL)
		}
		fmt.Fprint(w, `{"result":{"rows":[{"rank":1}],"contest":{"id":7},"problems":[{"index":"A","name":"Breeze","contestId":7}]},"status":"OK"}`)
	}))
	defer srv.Close()
	cl := cf.New(srv.URL)
	cl.Interval = 0
	deps := Deps{Now: func() time.Time { return now }, FetchContest: func(id int) error {
		_, err := refresh.ContestProblems(context.Background(), db, cl, id)
		return err
	}, Reload: func() (Data, error) {
		ps, err := db.Problems()
		return Data{Problems: ps}, err
	}}
	m := New(nil, "", deps).WithData(Data{Contests: []cf.Contest{c}})
	for _, k := range []string{"2", "/", "a", "u"} {
		m, _ = send(m, k)
	}
	m, cmd := send(m, "enter")
	if cmd != nil || m.contestOpen == nil {
		t.Fatal("search Enter should open the contest, but not fetch before kickoff")
	}
	mustHave(t, plain(m), "not started")
	now = time.Unix(1070, 0)
	m, cmd = send(m, "enter")
	if cmd == nil || !m.fetching[7] {
		t.Fatal("stale BEFORE suppressed a valid retry")
	}
	m, _ = send(m, "j")
	if m.cpCursor < 0 {
		t.Fatal("empty selection became negative")
	}
	if _, duplicate := send(m, "r"); duplicate != nil {
		t.Fatal("duplicate in-flight fetch")
	}
	m = feedCmd(m, cmd)
	mustHave(t, plain(m), "Breeze")
	m, _ = send(m, "enter")
	if m.open == nil || m.open.URL() != "https://codeforces.com/contest/7/problem/A" {
		t.Fatalf("live statement: %+v", m.open)
	}
	if err = db.SaveProblemset([]cf.Problem{{ContestID: 5, Index: "A"}}, now); err != nil {
		t.Fatal(err)
	}
	ps, err := db.Problems()
	if err != nil || len(ps) != 2 {
		t.Fatalf("archive refresh erased the live problem: %+v %v", ps, err)
	}
	c.Phase = "FINISHED"
	if err = db.SaveContests([]cf.Contest{c}, now); err != nil {
		t.Fatal(err)
	}
	if err = db.SaveProblemset(nil, now); err != nil {
		t.Fatal(err)
	}
	ps, err = db.Problems()
	if err != nil || len(ps) != 0 {
		t.Fatalf("finished round should defer to archive: %+v %v", ps, err)
	}
}

func TestContestMouseAndStaleResponses(t *testing.T) {
	cs := []cf.Contest{{ID: 7, Phase: "CODING", Start: 1}, {ID: 8, Phase: "CODING", Start: 2}}
	deps := Deps{FetchContest: func(id int) error { return fmt.Errorf("failure %d", id) }, Mouse: true}
	m := New(nil, "", deps).WithContests(cs)
	m, _ = send(m, "2")
	nm, a := m.Update(tea.MouseClickMsg{X: 3, Y: m.contentTop() + 1, Button: tea.MouseLeft})
	m = nm.(Model)
	if a == nil || !m.fetching[7] {
		t.Fatal("click should launch the same fetch as Enter")
	}
	m, _ = send(m, "esc")
	m, _ = send(m, "j")
	m, b := send(m, "enter")
	if b == nil || !m.fetching[8] {
		t.Fatal("another round blocked the selected contest")
	}
	m = feedCmd(m, b)
	m = feedCmd(m, a)
	mustHave(t, plain(m), "failure 8", "retry")
	mustLack(t, plain(m), "failure 7")
}

func TestContestReloadAndEmptyResults(t *testing.T) {
	for _, tc := range []struct {
		err  error
		want string
	}{{errors.New("read failed"), "read failed"}, {nil, "No problems returned"}} {
		var opened string
		deps := Deps{FetchContest: func(id int) error { return nil }, Reload: func() (Data, error) { return Data{}, tc.err }, OpenURL: func(u string) error { opened = u; return nil }}
		m := New(nil, "", deps).WithContests([]cf.Contest{{ID: 7, Phase: "CODING"}})
		m, _ = send(m, "2")
		m, cmd := send(m, "enter")
		m = feedCmd(m, cmd)
		mustHave(t, plain(m), tc.want, "browser")
		m, cmd = send(m, "o")
		collect(cmd)
		if opened != "https://codeforces.com/contest/7" {
			t.Fatalf("bad fallback: %s", opened)
		}
		m, cmd = send(m, "enter")
		if cmd == nil || !m.fetching[7] {
			t.Fatal("Enter must retry")
		}
	}
}

func TestLiveSessionEmptyRailRetry(t *testing.T) {
	now := time.Unix(100_600, 0)
	c := cf.Contest{ID: 7, Name: "Live", Start: 100_000, Duration: 7200, Phase: "CODING"}
	var calls int
	deps := Deps{Now: func() time.Time { return now }, FetchContest: func(int) error {
		calls++
		if calls == 1 {
			return errors.New("standings unavailable")
		}
		return nil
	}, Reload: func() (Data, error) {
		return Data{Problems: []cf.Problem{{ContestID: 7, Index: "A", Name: "Fresh"}}}, nil
	},
		StartSession: func(c cf.Contest, mode string) (session.Session, error) {
			return session.Session{ContestID: c.ID, Name: c.Name, Start: c.Start, End: c.Start + c.Duration, Mode: mode}, nil
		}}
	m := New(nil, "", deps).WithData(Data{Handle: "me", Contests: []cf.Contest{c}})
	m, _ = send(m, "2")
	m, pending := send(m, "enter")
	m, _ = send(m, "s")
	m, _ = send(m, "s")
	m = feedCmd(m, pending)
	for _, rail := range []int{railCompact, railOff, railFull} {
		m.cm.rail = rail
		mustHave(t, plain(m), "standings unavailable", "retry", "browser")
	}
	now = now.Add(5 * time.Second)
	if _, cmd := m.liveTick(); cmd != nil {
		t.Fatal("failure should back off before the next automatic request")
	}
	m, retry := send(m, "enter")
	if retry == nil {
		t.Fatal("explicit retry should not wait for backoff")
	}
	m = feedCmd(m, retry)
	// The successful retry immediately opens A without a second key or tick.
	if m.sess == nil || m.open == nil || !m.open.Live || !strings.HasSuffix(m.open.URL(), "/contest/7/problem/A") {
		t.Fatalf("recovery lost live session: %+v %+v", m.open, m.sess)
	}
}

func TestOpenModalFollowsUpdatedCatalog(t *testing.T) {
	c := cf.Contest{ID: 7, Phase: "BEFORE", Start: 99999}
	m := New(nil, "", Deps{Now: func() time.Time { return time.Unix(400, 0) }, FetchContest: func(int) error { return nil }}).WithContests([]cf.Contest{c})
	m, _ = send(m, "2")
	m, _ = send(m, "enter")
	c.Phase = "CODING"
	m = m.WithData(Data{Contests: []cf.Contest{c}})
	if _, cmd := send(m, "r"); cmd == nil {
		t.Fatal("modal still holds the pre-refresh phase")
	}
}
