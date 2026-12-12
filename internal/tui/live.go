package tui

import (
	"fmt"
	"slices"
	"strings"
	"time"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/session"
)

// The catalog is cached for an hour. Once the advertised kickoff is reached,
// let Codeforces decide whether problems are public (a start may be delayed).
func (m Model) contestUpcoming(c cf.Contest) bool {
	return c.Phase == "BEFORE" && (c.Start <= 0 || m.clock().Unix() < c.Start)
}

// Mark only the copy used for loading/browsing. The same problem can later be
// opened in practice, and its cache key must not depend on the route.
func (m Model) routedProblem(p cf.Problem) cf.Problem {
	if p.Source() == cf.SourceCF {
		if m.isBlind(p) {
			p.Live = m.sess.Mode == session.Live
		} else if c := m.contestOpen; c != nil && c.ID == p.ContestID && m.tab == 1 {
			p.Live = !c.Finished()
		}
	}
	return p
}

type contestFetchedMsg struct {
	id   int
	data Data
	err  error
}

// The cache write and reload are a single operation from the UI's perspective.
// A slow fetch for round A must not block B, or overwrite its note or cursor.
func (m Model) requestContest(id int) (Model, tea.Cmd) {
	if m.fetching[id] {
		return m, nil
	}
	fetch, reload := m.deps.FetchContest, m.deps.Reload
	if fetch == nil {
		m.contestNote = "contest download unavailable"
		return m, nil
	}
	if m.fetching == nil {
		m.fetching = make(map[int]bool)
	}
	m.fetching[id], m.contestNote = true, ""
	if m.sess != nil && m.sess.ContestID == id {
		m.sessFetchAt = m.clock()
	}
	return m, func() tea.Msg {
		msg := contestFetchedMsg{id: id, err: fetch(id)}
		if msg.err == nil && reload != nil {
			msg.data, msg.err = reload()
			if msg.err != nil {
				msg.err = fmt.Errorf("reload problem list: %w", msg.err)
			}
		}
		return msg
	}
}

func (m Model) onContestFetched(msg contestFetchedMsg) Model {
	delete(m.fetching, msg.id)
	live := m.sess != nil && m.sess.Mode == session.Live && m.sess.ContestID == msg.id
	if !live && (m.contestOpen == nil || m.contestOpen.ID != msg.id) {
		return m
	}
	switch {
	case msg.err != nil:
		m.contestNote = clean(msg.err.Error())
	case !slices.ContainsFunc(msg.data.Problems, func(p cf.Problem) bool {
		return p.Source() == cf.SourceCF && p.ContestID == msg.id
	}):
		m.contestNote = "No problems returned by Codeforces. Retry or open the contest in your browser."
	default:
		// Do not roll back a session started while the cache reload was in flight.
		d := m.raw
		d.Problems = msg.data.Problems
		if d.Contests == nil {
			d.Contests = m.contests
		}
		m = m.WithData(d)
		if m.sessConfirm == "" {
			m.contestNote = ""
		}
		m.fetchFails = 0
		return m
	}
	if live {
		m.fetchFails++
		m.sessFetchAt = m.clock()
	}
	return m
}

func (m Model) openContestURL(id int) (Model, tea.Cmd) {
	url := fmt.Sprintf("%s/contest/%d", cf.BaseURL, id)
	if open := m.deps.OpenURL; open != nil {
		return m, func() tea.Msg {
			if err := open(url); err != nil {
				return contestBrowserErr{id, url}
			}
			return nil
		}
	}
	m.contestNote = url
	return m, nil
}

type contestBrowserErr struct {
	id  int
	url string
}

func (m Model) awaitingLive() bool {
	return m.sess != nil && m.sess.Mode == session.Live && !m.viewing() && len(m.cmProblems()) == 0
}

func (m Model) liveWaitKey(k string) (Model, tea.Cmd, bool) {
	switch k {
	case "enter", "r", "ctrl+r":
		if !m.sess.Started(m.clock()) {
			return m, nil, true
		}
		m, cmd := m.requestContest(m.sess.ContestID)
		return m, cmd, true
	case "o":
		m, cmd := m.openContestURL(m.sess.ContestID)
		return m, cmd, true
	case "q", "esc":
		m.sessSum = true
		return m, nil, true
	case "ctrl+c", "ctrl+k", "?":
		return m, nil, false
	}
	return m, nil, true // the problem list underneath is not interactive
}

func (m Model) viewLiveWait(b *strings.Builder) string {
	st := m.styles()
	b.WriteString("  " + st.Warn.Render(m.sessLine()) + "\n\n")
	text := "Waiting for Codeforces to publish problems."
	switch {
	case !m.sess.Started(m.clock()):
		text = "Problems will load at the scheduled start."
	case m.fetching[m.sess.ContestID]:
		text = "Fetching problems from Codeforces..."
	case m.contestNote != "":
		text = m.contestNote
	}
	for _, l := range wrap(text, max(12, m.width-4)) {
		b.WriteString("  " + l + "\n")
	}
	if m.standErr != "" && m.standErr != text {
		b.WriteString("  Standings: " + m.standErr + "\n")
	}
	hint := "o open in browser  alt+x summary"
	if m.sess.Started(m.clock()) {
		hint = "enter retry  " + hint
	}
	b.WriteString("\n  " + st.Accent.Render(hint) + "\n")
	return hint
}

// Automatic retries back off to once a minute; explicit retry is always available.
func (m Model) liveRetryDelay() time.Duration {
	return min(time.Minute, 5*time.Second<<min(m.fetchFails, 4))
}
