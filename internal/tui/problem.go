package tui

import (
	"fmt"
	"strings"

	xansi "github.com/charmbracelet/x/ansi"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/store"
)

// Case is one test shown in the Tests pane: a Sample Test or a Custom Test.
type Case struct {
	Name, Input, Want string
	Custom            bool
}

// caseRow is a Case with its latest Local Verdict, if a Test Run has reported it.
type caseRow struct {
	Case
	Res *runner.Result
}

// Panes of the split Problem view.
const (
	paneStatement = iota
	paneTests
	paneDetail
	panes
)

// loadCases rebuilds the test list: the statement's Samples, then the Custom Tests on disk.
func (m Model) loadCases() Model {
	m.cases = nil
	if m.detail != nil {
		for i, s := range m.detail.Samples {
			m.cases = append(m.cases, Case{Name: fmt.Sprintf("sample-%d", i+1), Input: s.Input, Want: s.Output})
		}
	}
	if m.deps.Customs != nil && m.open != nil {
		if cs, err := m.deps.Customs(*m.open); err == nil {
			for _, c := range cs {
				c.Custom = true
				m.cases = append(m.cases, c)
			}
		}
	}
	m.tsel = min(m.tsel, max(0, len(m.cases)-1))
	return m
}

// allRows pairs every Case with its result from the latest Test Run.
func (m Model) allRows() []caseRow {
	rows := make([]caseRow, len(m.cases))
	seen := map[string]bool{}
	for i, c := range m.cases {
		rows[i].Case = c
		seen[c.Name] = true
		if m.run != nil {
			for j := range m.run.results {
				if m.run.results[j].Name == c.Name {
					rows[i].Res = &m.run.results[j]
				}
			}
		}
	}
	if m.run != nil { // a result for a test no longer listed (e.g. deleted mid-run)
		for j := range m.run.results {
			if r := &m.run.results[j]; !seen[r.Name] {
				rows = append(rows, caseRow{Case: Case{Name: r.Name, Want: r.Expected}, Res: r})
			}
		}
	}
	return rows
}

// selected is the highlighted row of the Tests pane.
func (m Model) selected() (caseRow, bool) {
	rows := m.rows()
	if m.tsel < 0 || m.tsel >= len(rows) {
		return caseRow{}, false
	}
	return rows[m.tsel], true
}

// split reports whether the Problem view has room for the two-column layout, and its column widths.
func (m Model) split() (left, right int, ok bool) {
	w := m.contentWidth()
	if w < 100 || m.height < 16 || m.paneHeight() < 14 {
		return 0, 0, false
	}
	right = min(58, max(42, w*2/5))
	right = max(30, min(right+m.wAdj, w-40)) // user resize, kept in bounds
	return w - right - 1, right, true
}

// stmtWidth is the width the statement is wrapped to.
func (m Model) stmtWidth() int {
	if l, _, ok := m.split(); ok {
		return l - 4
	}
	return m.contentWidth() - 4
}

// paneHeight is the height of the split view's panes: everything the header and footer leave, so
// zen mode (neither) fills the window.
func (m Model) paneHeight() int {
	slack := 0
	if m.ftrOn() {
		slack = 1 // room for a toast above the footer
	}
	return max(6, m.height-m.contentTop()-m.footerSize()-slack)
}

// stmtLines is the statement as shown in the split view's left pane.
func (m Model) stmtLines() []string {
	lines := make([]string, 0, len(m.body)+2)
	for _, l := range m.body {
		lines = append(lines, stripHeadingMarks(l))
	}
	return lines
}

// stripHeadingMarks turns glamour's "### Input" into "Input": the colour already marks a heading.
func stripHeadingMarks(l string) string {
	i := strings.Index(l, "### ")
	if i < 0 || strings.TrimSpace(xansiStrip(l[:i])) != "" {
		return l
	}
	return l[:i] + l[i+4:]
}

// splitGeom is the sizes of the split view's boxes (right column: info, tests, detail).
type splitGeom struct{ lw, rw, h, infoH, testsH, detH int }

func (m Model) splitGeom() (splitGeom, bool) {
	lw, rw, ok := m.split()
	if !ok {
		return splitGeom{}, false
	}
	h := m.paneHeight()
	info := m.infoLines(rw - 4)
	infoH := min(len(info)+2, max(5, h/3))
	if m.zen {
		infoH = 0
	}
	testsH := min(max(len(m.rows())+3+m.compileLines(), 5), max(5, (h-infoH)/2))
	testsH = max(5, min(testsH+m.hAdj, h-infoH-4)) // user resize
	detH := h - infoH - testsH
	if detH < 4 { // very short terminal: drop the detail pane
		detH, testsH = 0, h-infoH
	}
	return splitGeom{lw, rw, h, infoH, testsH, detH}, true
}

// viewSplit draws the two-column Problem view and returns the footer hints.
func (m Model) viewSplit(b *strings.Builder, lw, rw int) string {
	st := m.styles()
	g, _ := m.splitGeom()
	h := g.h
	p := *m.open

	// left: the statement
	body := m.paintStmt(m.stmtBody())
	inner := h - 2
	off := min(m.scroll, max(0, len(body)-inner))
	end := min(len(body), off+inner)
	note := ""
	if len(body) > inner {
		note = fmt.Sprintf("%d%%", 100*end/len(body))
	}
	title := fmt.Sprintf("%s  %s", p.Code(), clean(p.Name))
	left := box(title, m.highlight(paneStatement, off, body[off:end]), note, lw, h, m.pane == paneStatement, st, m.borderStyle())

	var right []string
	if g.infoH > 0 {
		right = append(right, box("Problem", m.infoLines(rw-4), "", rw, g.infoH, false, st, m.borderStyle())...)
	}
	tl, tnote, _ := m.testsLines(rw-4, g.testsH-2)
	right = append(right, box(m.testsTitle(), tl, tnote, rw, g.testsH, m.pane == paneTests, st, m.borderStyle())...)
	if g.detH > 0 {
		dl, dtitle := m.detailLines(rw - 4)
		if m.strs != nil {
			dl, dtitle = m.stressPanel(), "Stress"
		}
		off := min(m.detScroll, max(0, len(dl)-(g.detH-2)))
		dnote := ""
		if len(dl) > g.detH-2 {
			dnote = fmt.Sprintf("%d/%d", off+1, len(dl))
		}
		end := min(len(dl), off+g.detH-2)
		right = append(right, box(dtitle, m.highlight(paneDetail, off, dl[off:end]), dnote, rw, g.detH, m.pane == paneDetail, st, m.borderStyle())...)
	}
	for _, l := range joinCols(left, lw, right, " ") {
		b.WriteString(l + "\n")
	}
	return "{problem.pane_next} pane  {problem.down}/{problem.up} move  {problem.failed_only} failed only  {problem.prev_failure}/{problem.next_failure} failed  {problem.edit} edit  {problem.notes} note  {problem.copy} copy " + m.copyHint() + "  {problem.manage_tests} tests  {problem.run_tests} run  {problem.submit} submit  {problem.stress} stress  {problem.snippets} snippets  {problem.cycle_mode} mode  {problem.language} lang  {problem.open_browser} browser  {problem.back} back  {common.help} help  {problem.quit} quit"
}

// infoLines is the Problem box: rating, limits, tags, language and Submission status.
func (m Model) infoLines(w int) []string {
	st := m.styles()
	p := *m.open
	rating := "unrated"
	if p.Rating > 0 {
		rating = fmt.Sprint(p.Rating)
	}
	if m.isBlind(p) {
		rating = "hidden during the session"
	}
	mark := ""
	switch m.statusOf(p) {
	case store.StatusSolved:
		mark = "  " + st.Good.Render("✓ solved")
	case store.StatusAttempted:
		mark = "  " + st.Warn.Render("~ attempted")
	}
	lines := []string{st.Dim.Render("rating ") + rating + mark}
	if d := m.detail; d != nil {
		lim := fmt.Sprintf("%.4g s · %d MB", float64(d.TimeLimitMS)/1000, d.MemoryLimitMB)
		if d.Interactive {
			lim += " · interactive"
		}
		lines = append(lines, st.Dim.Render("limits ")+lim)
	}
	lines = append(lines, m.tagLines(w)...)
	if m.deps.Note != nil {
		if first := firstLine(m.deps.Note(p)); first != "" {
			lines = append(lines, st.Dim.Render("note   ")+clip(clean(first), max(8, w-7)))
		}
	}
	lines = append(lines, m.submissionLines()...)
	return lines
}

// tagLines are the Problem's tags, chips wrapped to w, or a hint while they are hidden.
func (m Model) tagLines(w int) []string {
	st := m.styles()
	p := *m.open
	if len(p.Tags) == 0 {
		return nil
	}
	if !m.showTags {
		return []string{st.Dim.Render("tags   click or v to show")}
	}
	var lines []string
	cur := st.Dim.Render("tags   ")
	first := true
	for _, t := range p.Tags {
		chip := clean(t)
		if !first && lenPlain(cur)+len(chip)+3 > w {
			lines = append(lines, cur)
			cur = "       "
			first = true
		}
		if !first {
			cur += st.Dim.Render(" · ")
		}
		cur += st.Accent.Render(chip)
		first = false
	}
	return append(lines, cur)
}

func lenPlain(s string) int { return len([]rune(xansiStrip(s))) }

// compileLines is how many lines the compile status takes in the Tests pane.
func (m Model) compileLines() int {
	if m.run == nil || m.run.compile == "" {
		return 0
	}
	return min(5, 1+strings.Count(strings.TrimRight(m.run.compile, "\n"), "\n"))
}

// testsLines lists every test with its verdict, scrolled to keep the selection visible.
func (m Model) testsLines(w, h int) ([]string, string, []int) {
	st := m.styles()
	r := m.run
	note := m.testsStatus()
	lines := m.compileTestLines()
	rows := m.rows()
	if len(rows) == 0 && r != nil && r.failedOnly {
		lines = append(lines, st.Dim.Render("No failed tests"))
	} else if len(rows) == 0 {
		lines = append(lines, st.Dim.Render("no tests yet: T to add one"))
	}
	list, passed := m.testRowLines(rows)
	room := max(1, h-len(lines))
	start := max(0, min(m.tsel-room/2, len(list)-room))
	end := min(len(list), start+room)
	lines = append(lines, list[start:end]...)
	if r != nil && !r.running && len(r.results) > 0 {
		if r.failedOnly {
			for _, res := range r.results {
				if res.Verdict == runner.AC {
					passed++
				}
			}
		}
		note = fmt.Sprintf("%d/%d AC", passed, max(r.total, len(r.results)))
		if r.overall != "" && r.overall != runner.AC {
			note += " " + strings.TrimSpace(r.overall)
		}
	}
	return lines, note, testRowAt(len(lines), start, end)
}

// testsStatus is the Tests pane's note while a run goes on or has an overall verdict.
func (m Model) testsStatus() string {
	switch r := m.run; {
	case r == nil:
		return ""
	case r.running:
		return "running..."
	case r.overall != "":
		return strings.TrimSpace(r.overall)
	}
	return ""
}

// compileTestLines is the compile status at the top of the Tests pane, at most five lines.
func (m Model) compileTestLines() []string {
	st := m.styles()
	r := m.run
	if r == nil || r.compile == "" {
		return nil
	}
	var lines []string
	for i, l := range strings.Split(strings.TrimRight(r.compile, "\n"), "\n") {
		if i == 0 && (r.compile == "compiling..." || strings.HasPrefix(r.compile, "ok")) {
			lines = append(lines, st.Dim.Render("compile: "+r.compile))
			break
		}
		if i == 0 {
			lines = append(lines, "compile: "+m.verdictStyle("CE"))
		}
		if len(lines) < 5 {
			lines = append(lines, st.Dim.Render(clean(l)))
		}
	}
	return lines
}

// testRowLines lists every row with its verdict and timing, and counts the ones that passed.
func (m Model) testRowLines(rows []caseRow) ([]string, int) {
	st := m.styles()
	var list []string
	passed := 0
	for i, row := range rows {
		cur := "  "
		if i == m.tsel {
			cur = st.Accent.Render("> ")
			if m.pane != paneTests {
				cur = st.Dim.Render("> ")
			}
		}
		kind := st.Dim.Render("sample")
		if row.Custom {
			kind = st.Warn.Render("custom")
		}
		line := fmt.Sprintf("%s%s%-10s %s", cur, m.markCol(row.Name), row.Name, kind)
		if row.Res != nil {
			line = fmt.Sprintf("%s%s%-10s %s %5d ms %6.1f MB", cur, m.markCol(row.Name), row.Name, m.verdictStyle(row.Res.Verdict), row.Res.TimeMS, row.Res.MemoryMB)
			if row.Res.Verdict == runner.AC {
				passed++
			}
		}
		list = append(list, line)
	}
	return list, passed
}

// testRowAt maps each Tests pane line to its row index, -1 for the lines above the list.
func testRowAt(n, start, end int) []int {
	rowAt := make([]int, n)
	for i := range rowAt {
		rowAt[i] = -1
	}
	for i := start; i < end; i++ {
		rowAt[n-(end-start)+(i-start)] = i
	}
	return rowAt
}

// detailLines shows the selected test: input, expected, actual output and any mismatch.
func (m Model) detailLines(w int) ([]string, string) {
	st := m.styles()
	row, ok := m.selected()
	if !ok {
		return []string{st.Dim.Render("select a test")}, "Test"
	}
	title := row.Name
	var lines []string
	section := func(name string, text string, bad int) {
		lines = append(lines, st.Accent.Render(name))
		ls := cleanLines(text)
		if strings.TrimSpace(text) == "" {
			lines = append(lines, st.Dim.Render("  (empty)"))
		}
		for i, l := range ls {
			if strings.TrimSpace(text) == "" {
				break
			}
			if i == bad {
				l = st.Bad.Render(l)
			}
			lines = append(lines, "  "+l)
		}
	}
	bad := -1
	if res := row.Res; res != nil {
		title += "  " + strings.TrimSpace(res.Verdict)
		if res.Mismatch != nil {
			bad = res.Mismatch.Line - 1
		}
	}
	section("Input", row.Input, -1)
	section("Expected", row.Want, bad)
	if res := row.Res; res != nil {
		section("Output", res.Output, bad)
		if res.Mismatch != nil {
			mm := res.Mismatch
			lines = append(lines, st.Bad.Render(fmt.Sprintf("line %d col %d: want %q got %q", mm.Line, mm.Col, clip(clean(mm.Want), 24), clip(clean(mm.Got), 24))))
		} else if res.Note != "" {
			lines = append(lines, st.Warn.Render(clean(res.Note)))
		}
		if strings.TrimSpace(res.Stderr) != "" {
			section("Stderr", res.Stderr, -1)
		}
	} else {
		lines = append(lines, "", st.Dim.Render(m.kx("press {problem.run_tests} to run")))
	}
	return lines, title
}

func xansiStrip(s string) string { return xansi.Strip(s) }

// firstLine is the first non-blank line of s, markdown heading marks removed.
func firstLine(s string) string {
	for _, l := range strings.Split(s, "\n") {
		if l = strings.TrimSpace(strings.TrimLeft(strings.TrimSpace(l), "#")); l != "" {
			return l
		}
	}
	return ""
}
