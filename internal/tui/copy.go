package tui

import (
	"fmt"
	"strings"

	tea "charm.land/bubbletea/v2"
)

// copyText is the plain text of the focused Problem pane: the whole question, every test, or the selected test.
func (m Model) copyText() (what, text string) {
	var b strings.Builder
	switch m.pane {
	case paneTests:
		what = "tests"
		for _, r := range m.rows() {
			writeCase(&b, r)
		}
	case paneDetail:
		row, ok := m.selected()
		if !ok {
			return "", ""
		}
		what = row.Name
		writeCase(&b, row)
	default:
		what = "question"
		p := *m.open
		fmt.Fprintf(&b, "%s  %s\n", p.Code(), p.Name)
		rating := "unrated"
		if p.Rating > 0 {
			rating = fmt.Sprint(p.Rating)
		}
		fmt.Fprintf(&b, "Difficulty: %s\n", rating)
		if len(p.Tags) > 0 {
			fmt.Fprintf(&b, "Tags: %s\n", strings.Join(p.Tags, ", "))
		}
		if d := m.detail; d != nil {
			fmt.Fprintf(&b, "Limits: %.4g s, %d MB\n", float64(d.TimeLimitMS)/1000, d.MemoryLimitMB)
		}
		fmt.Fprintf(&b, "%s\n\n", p.URL())
		for _, l := range m.stmtLines() {
			b.WriteString(strings.TrimRight(xansiStrip(l), " ") + "\n")
		}
		for _, r := range m.allRows() {
			writeCase(&b, r)
		}
	}
	return what, strings.TrimSpace(b.String()) + "\n"
}

func writeCase(b *strings.Builder, r caseRow) {
	fmt.Fprintf(b, "\n%s\nInput:\n%s\nExpected:\n%s\n", r.Name, strings.TrimRight(r.Input, "\n"), strings.TrimRight(r.Want, "\n"))
	if r.Res != nil {
		fmt.Fprintf(b, "Verdict: %s\nOutput:\n%s\n", strings.TrimSpace(r.Res.Verdict), strings.TrimRight(r.Res.Output, "\n"))
	}
}

// copyHint names what y copies for the focused pane, for the footer.
func (m Model) copyHint() string {
	switch m.pane {
	case paneTests:
		return "all tests"
	case paneDetail:
		return "this test"
	}
	return "statement"
}

// copyPane puts the focused pane on the clipboard (OSC 52, works over ssh/tmux).
func (m Model) copyPane() (Model, tea.Cmd) {
	what, text := m.copyText()
	if text == "" {
		m.Notice = "nothing to copy"
		return m, nil
	}
	m.Notice = "copied " + what
	return m, tea.SetClipboard(text)
}

// copyCase puts only the selected test's raw input or expected output on the clipboard.
func (m Model) copyCase(field string) (Model, tea.Cmd) {
	row, ok := m.selected()
	if !ok || m.pane == paneStatement {
		m.Notice = "select a test to copy its " + field
		return m, nil
	}
	text := row.Input
	switch field {
	case "expected":
		text = row.Want
	case "output":
		if row.Res == nil {
			m.Notice = "no output yet: run tests first"
			return m, nil
		}
		text = row.Res.Output
	}
	m.Notice = "copied " + row.Name + " " + field
	return m, tea.SetClipboard(strings.TrimRight(text, "\n") + "\n")
}
