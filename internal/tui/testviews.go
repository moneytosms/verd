package tui

import (
	"fmt"
	"strings"

	tea "charm.land/bubbletea/v2"

	"github.com/moneytosms/verd/internal/runner"
)

// Keep the selected pane visible when the editor or contest rail leaves too
// little room for all three. Widths stay fixed when the selected tab changes.
func (m Model) compactTabs() [panes]string {
	labels := [panes]string{"Statement", "Tests", "Output"}
	if m.contentWidth() < 28 {
		labels = [panes]string{"Stmt", "Tests", "Out"}
	}
	for i, label := range labels {
		if i == m.pane {
			labels[i] = "[" + label + "]"
		} else {
			labels[i] = " " + label + " "
		}
	}
	return labels
}

func (m Model) compactHeight() int { return max(1, m.page()-2) }

func (m Model) compactStatement() []string {
	lines := m.content()
	if m.loading {
		lines = append(lines, "", "loading...")
	}
	if m.errMsg != "" {
		lines = append(lines, "", m.styles().Bad.Render(m.kx(clean(m.errMsg))))
	}
	return lines
}

func (m Model) viewCompact(b *strings.Builder) string {
	st := m.styles()
	for i, label := range m.compactTabs() {
		if i == m.pane {
			b.WriteString(st.Accent.Bold(true).Render(label))
		} else {
			b.WriteString(st.Dim.Render(label))
		}
	}
	b.WriteByte('\n')
	h, w := m.compactHeight(), m.contentWidth()
	switch m.pane {
	case paneStatement:
		lines := m.compactStatement()
		start := min(m.scroll, max(0, len(lines)-h))
		for _, line := range lines[start:min(len(lines), start+h)] {
			b.WriteString(" " + line + "\n")
		}
		return "{problem.back} back  {problem.pane_next} pane  {problem.edit} edit  {problem.stress} stress  {problem.run_tests} test  {problem.notes} note  {problem.submit} submit  {problem.add_test} add test  {problem.language} lang  {problem.cycle_mode} mode  {problem.down}/{problem.up} scroll  {problem.refetch} refetch  {problem.open_browser} browser  {common.help} help  {problem.quit} quit"
	case paneTests:
		lines, note, _ := m.testsLines(w-4, h-2)
		for _, line := range box("Tests ["+m.tag()+"]", lines, note, w, h, true, st, m.borderStyle()) {
			b.WriteString(line + "\n")
		}
	case paneDetail:
		lines, title := m.detailLines(w - 4)
		if m.strs != nil {
			lines, title = m.stressPanel(), "Stress"
		}
		start := min(m.detScroll, max(0, len(lines)-max(1, h-2)))
		end := min(len(lines), start+max(1, h-2))
		note := fmt.Sprintf("%d-%d/%d", min(start+1, len(lines)), end, len(lines))
		for _, line := range box(title, lines[start:end], note, w, h, true, st, m.borderStyle()) {
			b.WriteString(line + "\n")
		}
	}
	return "{problem.pane_next} pane  {problem.prev_failure}/{problem.next_failure} failed  {problem.fullview} full  {problem.diff} diff  {problem.run_tests} run  {problem.down}/{problem.up} move  {common.help} help"
}

func (m Model) clickCompact(x, y int) Model {
	if y == m.contentTop() {
		for i, label := range m.compactTabs() {
			if x < len(label) {
				m.pane = i
				break
			}
			x -= len(label)
		}
	} else if m.pane == paneTests {
		m = m.clickTest(y-m.contentTop()-2, splitGeom{rw: m.contentWidth(), testsH: m.compactHeight()})
	}
	return m
}

// jumpFailure skips passing, unjudged and unrun tests. A full view stays
// open so failures can be inspected without returning to the list.
func (m Model) jumpFailure(forward bool) Model {
	rows := m.rows()
	d := 1
	if !forward {
		d = -1
	}
	for n := 1; n <= len(rows); n++ {
		i := (m.tsel + n*d + len(rows)) % len(rows)
		if res := rows[i].Res; res != nil && res.Verdict != "" && res.Verdict != runner.AC && res.Verdict != runner.Unk {
			m.tsel, m.detScroll, m.fullOff, m.fullX = i, 0, 0, 0
			if !m.full {
				m.pane = paneDetail
			}
			return m
		}
	}
	m.Notice = "no failing tests"
	return m
}

// Clamp the stored offsets, not just the slice drawn this frame. If the offset
// once overshot the bottom, even by a page, k must scroll up immediately.
func (m Model) clampTestViews(old Model, msg tea.Msg) Model {
	if !m.viewing() {
		return m
	}
	if m.tsel != old.tsel {
		m.detScroll = 0
	}
	// PTY output and session ticks do not change test geometry: avoid laying
	// out large outputs twice on each editor frame.
	switch msg.(type) {
	case tea.KeyPressMsg, tea.MouseWheelMsg, tea.WindowSizeMsg, tea.MouseClickMsg, testEventMsg, stressEventMsg, detailMsg, ConfigChangedMsg, editorDoneMsg:
	default:
		if old.contentWidth() == m.contentWidth() {
			return m
		}
	}
	if m.detScroll > 0 {
		width, room := m.contentWidth()-4, max(1, m.compactHeight()-2)
		if g, ok := m.splitGeom(); ok {
			width, room = g.rw-4, g.detH-2
		}
		m.detScroll = min(m.detScroll, max(0, len(m.detailBody(width))-room))
	}
	if m.full && (m.fullOff > 0 || m.fullX > 0) {
		m = m.clampFull()
	}
	if r := m.run; r != nil && r.diff && r.diffOff > 0 {
		if row, ok := m.selected(); ok && row.Res != nil {
			r.diffOff = min(r.diffOff, m.maxDiffOffset(*row.Res))
		} else {
			r.diffOff = min(r.diffOff, m.maxTextOffset(cleanLines(r.compile)))
		}
	}
	if s := m.strs; s != nil && s.diff && s.diffOff > 0 {
		s.diffOff = min(s.diffOff, m.maxDiffOffset(s.counterexample()))
	}
	return m
}

func (m Model) clampFull() Model {
	row, ok := m.selected()
	if !ok {
		m.fullOff, m.fullX = 0, 0
		return m
	}
	screen := m
	screen.width = m.contentWidth()
	w, h := screen.modalSize(screen.width, screen.height)
	cw := max(4, w-6)
	rows, _ := m.fullRows(row, cw, m.fullWrap)
	room := h - 2
	if res := m.result(row); res != nil {
		room -= len(m.fullHead(row, res, cw))
	}
	m.fullOff = min(m.fullOff, max(0, len(rows)-max(1, room)))
	if m.fullX > 0 {
		limit := 0
		if !m.fullWrap {
			for _, r := range rows {
				limit = max(limit, len([]rune(r.text))-cw)
			}
		}
		m.fullX = min(m.fullX, limit)
	}
	return m
}

func (m Model) maxTextOffset(lines []string) int {
	_, h := m.modalSize(100, 36)
	return max(0, len(lines)-max(3, h-3))
}

func (m Model) maxDiffOffset(res runner.Result) int {
	switch res.Verdict {
	case runner.RE, runner.TLE, runner.MLE:
		return m.maxTextOffset(runtimeErrLines(res))
	}
	_, h := m.modalSize(100, 36)
	rows := h - 3
	if res.Mismatch != nil {
		rows--
	}
	return max(0, max(len(cleanLines(res.Expected)), len(cleanLines(res.Output)))-max(3, rows))
}
