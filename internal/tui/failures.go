package tui

import (
	"fmt"

	"github.com/moneytosms/verd/internal/runner"
)

func isFailure(r *runner.Result) bool {
	return r != nil && r.Verdict != "" && r.Verdict != runner.AC && r.Verdict != runner.Unk
}

// rows is the visible projection. Cases and results remain in suite order.
func (m Model) rows() []caseRow {
	rows := m.allRows()
	if m.run == nil || !m.run.failedOnly {
		return rows
	}
	visible := rows[:0]
	for _, row := range rows {
		if isFailure(row.Res) {
			visible = append(visible, row)
		}
	}
	return visible
}

func (m Model) testsTitle() string {
	if m.run != nil && m.run.failedOnly {
		n := 0
		for i := range m.run.results {
			if isFailure(&m.run.results[i]) {
				n++
			}
		}
		return fmt.Sprintf("Failed (%d) ", n) + m.kx("{problem.back} all")
	}
	return "Tests [" + m.tag() + "]"
}

func (m Model) toggleFailureFilter() Model {
	m.pane = paneTests
	switch r := m.run; {
	case r == nil:
		m.Notice = "run tests first"
	case r.running:
		m.Notice = "wait for tests to finish"
	case r.overall == runner.CE: // Keep the compiler output visible.
	case r.failedOnly:
		return m.clearFailureFilter()
	default:
		r.priorSelection = m.tsel
		return m.changeFailureFilter(true, 0)
	}
	return m
}

func (m Model) clearFailureFilter() Model {
	if m.run == nil || !m.run.failedOnly {
		return m
	}
	return m.changeFailureFilter(false, m.run.priorSelection)
}

// Keep the same case across index spaces, falling back to the old cursor
// when the filtered projection is empty.
func (m Model) changeFailureFilter(on bool, fallback int) Model {
	sel, ok := m.selected()
	m.run.failedOnly = on
	rows := m.rows()
	m.tsel, m.detScroll = min(fallback, max(0, len(rows)-1)), 0
	for i, row := range rows {
		if ok && sel.Name == row.Name {
			m.tsel = i
			break
		}
	}
	return m
}
