package tui

import (
	tea "charm.land/bubbletea/v2"
	"fmt"
	"github.com/moneytosms/verd/internal/stats"
	"github.com/moneytosms/verd/internal/store"
	"strings"
)

// Cache the second source count when the status map changes. Scrolling
// through the stats view never scans the archive or queries the database.
func countCSES(statuses map[string]store.Status) int {
	n := 0
	for id, state := range statuses {
		if state == store.StatusSolved && strings.HasSuffix(id, "cses") {
			n++
		}
	}
	return n
}

type cardDialog struct {
	options stats.CardOptions
	stem    string
}

func (c cardDialog) filename() string { return c.stem + "." + c.options.Format }

func (m Model) cardBox() []string {
	c := m.card
	o := c.options
	st := m.styles()
	w, _ := m.modalSize(66, 14)
	choice := func(enabled bool) string {
		if enabled {
			return "yes"
		}
		return "no"
	}
	body := []string{
		fmt.Sprintf("%d solved   /   Codeforces %d   CSES %d", m.stats.Solved+m.csesSolved, m.stats.Solved, m.csesSolved),
		"",
		"f   File type       " + st.Accent.Render(strings.ToUpper(o.Format)),
		"t   Theme           " + o.Theme,
		"p   Profile link     " + choice(o.IncludeProfile),
		"l   Problem links   " + choice(o.IncludeProblems) + " (up to 6)",
		"",
		st.Dim.Render("Local totals are not verified per account."),
		st.Dim.Render("Current directory, local file only"),
		c.filename(),
	}
	return box("Export stats", body, "enter save   esc cancel", w, len(body)+2, true, st, m.borderStyle())
}

type cardSaved struct {
	path string
	err  error
}

func (m Model) updateCard(k tea.KeyPressMsg) (tea.Model, tea.Cmd) {
	c := *m.card
	o := &c.options
	switch k.String() {
	case "esc", "q", "ctrl+c":
		m.card = nil
		return m, nil
	case "f":
		o.Format = map[string]string{"svg": "png", "png": "pdf", "pdf": "svg"}[o.Format]
	case "t":
		o.Theme = map[string]string{"current": "light", "light": "dark", "dark": "current"}[o.Theme]
	case "p":
		o.IncludeProfile = !o.IncludeProfile
	case "l":
		o.IncludeProblems = !o.IncludeProblems
	case "enter":
		m.card = nil
		save := m.deps.ExportStats
		if save == nil {
			m.Notice = "Export unavailable"
			return m, nil
		}
		return m, func() tea.Msg {
			path, err := save(c.filename(), c.options)
			return cardSaved{path, err}
		}
	}
	m.card = &c
	return m, nil
}
