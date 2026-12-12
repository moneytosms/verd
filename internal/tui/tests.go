package tui

import (
	"context"
	"fmt"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/theme"
)

// testRun is the state of the latest Test Run for the open Problem.
type testRun struct {
	failedOnly     bool
	priorSelection int
	id             int
	cancel         context.CancelFunc
	running        bool
	compile        string // "", "compiling...", "ok", "ok (cached)", or compiler output
	results        []runner.Result
	overall        string
	diff           bool
	diffOff        int
	diffInit       bool
	only           bool           // rerun of selected tests
	suiteKey       string         // results may only be combined within this suite
	total          int            // test count before filtering
	live           *runner.Result // partial output of the running test (Live runs)
}

type testEventMsg struct {
	id     int
	ev     runner.Event
	ch     <-chan runner.Event
	closed bool
}

func listen(id int, ch <-chan runner.Event) tea.Cmd {
	return func() tea.Msg {
		ev, ok := <-ch
		return testEventMsg{id: id, ev: ev, ch: ch, closed: !ok}
	}
}

// startTests begins a Test Run (cancelling any previous one) and returns the cmd that streams its events.
func (m Model) startTests() (Model, tea.Cmd) { return m.runTests(nil) }

// runTests is startTests, or with only set a rerun of just those tests: the other results stay.
func (m Model) runTests(only []string) (Model, tea.Cmd) {
	switch {
	case m.deps.Tests == nil || m.detail == nil:
		return m, nil
	case m.detail.Interactive:
		m.errMsg = "interactive Problem: local run unsupported"
		return m, nil
	}
	if m.run != nil && m.run.cancel != nil {
		m.run.cancel()
	}
	ctx, cancel := context.WithCancel(context.Background())
	ch, err := m.deps.Tests(ctx, *m.open, m.detail, RunOpts{Lang: m.lang(), Mode: runner.Mode(m.mode()), Only: only})
	if err != nil {
		cancel()
		m.errMsg = "tests: " + err.Error()
		return m, nil
	}
	id := 1
	if m.run != nil {
		id = m.run.id + 1
	}
	m.errMsg = ""
	run := &testRun{id: id, cancel: cancel, running: true, only: len(only) > 0}
	if run.only && m.run != nil {
		run.results, run.suiteKey, run.total = m.run.results, m.run.suiteKey, m.run.total
	}
	m = m.clearFailureFilter()
	m.run = run
	m = m.loadCases()
	return m, listen(id, ch)
}

// attachRun shows a Test Run started elsewhere (the server owns its lifetime).
func (m Model) attachRun(ch <-chan runner.Event) (Model, tea.Cmd) {
	if m.run != nil && m.run.cancel != nil {
		m.run.cancel()
	}
	id := 1
	if m.run != nil {
		id = m.run.id + 1
	}
	m.errMsg = ""
	m = m.clearFailureFilter()
	m.run = &testRun{id: id, running: true}
	return m, listen(id, ch)
}

func (m Model) stopTests() Model {
	if m.run != nil && m.run.cancel != nil {
		m.run.cancel()
	}
	m = m.clearFailureFilter()
	m.run = nil
	return m
}

func (m Model) onTestEvent(msg testEventMsg) (Model, tea.Cmd) {
	r := m.run
	if r == nil || msg.id != r.id {
		return m, nil // stale: that run was replaced or the Problem closed
	}
	if msg.closed {
		r.running = false
		return m, nil
	}
	switch ev := msg.ev; ev.Kind {
	case runner.CompileStarted:
		r.compile = "compiling..."
	case runner.CompileFinished:
		if ev.SuiteKey == "" || ev.SuiteKey != r.suiteKey {
			r.results = nil // do not show a clean sweep assembled from different Solutions
		}
		r.suiteKey, r.total = ev.SuiteKey, ev.TestCount
		switch {
		case ev.Err != "":
			r.compile = shortPaths(ev.Err)
		case ev.Interpreted:
			r.compile = "ok (interpreted)"
		case ev.Cached:
			r.compile = "ok (cached)"
		default:
			r.compile = "ok"
		}
	case runner.Output:
		r.live = &ev.Result
	case runner.TestFinished:
		r.live = nil
		if i := slices.IndexFunc(r.results, func(x runner.Result) bool { return x.Name == ev.Result.Name }); i >= 0 {
			r.results[i] = ev.Result
		} else {
			r.results = append(r.results, ev.Result)
		}
	case runner.Done:
		r.overall = ev.Verdict
		if r.only && ev.Verdict != runner.CE { // the verdict of the whole list, not of the one rerun
			r.overall = runner.AC
			for _, x := range r.results {
				if x.Verdict != runner.AC {
					r.overall = x.Verdict
					break
				}
			}
		}
		if r.overall == runner.AC && r.total > len(r.results) {
			r.overall = "partial"
		}
		m = m.cmCountRun(r.overall)
	}
	return m, listen(msg.id, msg.ch)
}

// absDir matches an absolute directory prefix in compiler output, so long workspace paths do not
// push the error text out of view.
var absDir = regexp.MustCompile(`(?m)(^|[\s(])(?:/[^\s/:]+)+/`)

func shortPaths(out string) string { return absDir.ReplaceAllString(out, "$1") }

// locRe matches a compiler "file:line[:col]:" location.
var locRe = regexp.MustCompile(`([^\s:"]+):(\d+)(?::\d+)?:`)

// compileLoc is the first error location in compiler output (else the first location); line 0 if none.
func compileLoc(out string) (file string, line int) {
	for _, l := range strings.Split(out, "\n") {
		if mm := locRe.FindStringSubmatch(l); mm != nil {
			n, _ := strconv.Atoi(mm[2])
			if strings.Contains(l, "error") {
				return mm[1], n
			}
			if line == 0 {
				file, line = mm[1], n
			}
		}
	}
	return
}

// editAtError opens the Solution at the first compile error's line and closes the CE modal.
func (m Model) editAtError() (tea.Model, tea.Cmd) {
	file, line := compileLoc(m.run.compile)
	switch {
	case m.deps.EditAt == nil:
		return m, nil
	case line == 0:
		m.Notice = "no file:line in the compiler output"
		return m, nil
	case m.deps.SolutionPath != nil && filepath.Base(file) != filepath.Base(m.deps.SolutionPath(*m.open, m.lang())):
		m.Notice = "first error is in " + file + ", not the Solution"
		return m, nil
	}
	m.run.diff = false
	cmd, err := m.deps.EditAt(*m.open, m.lang(), line)
	return m.afterOpen(cmd, err, "edit")
}

func (m Model) updateTests(msg tea.KeyPressMsg) (Model, tea.Cmd, bool) {
	r := m.run
	switch msg.String() {
	case "!":
		return m.toggleFailureFilter(), nil, true
	case "esc":
		if r != nil && r.failedOnly {
			return m.clearFailureFilter(), nil, true
		}
	case "t":
		nm, cmd := m.startTests()
		return nm, cmd, true
	case "n":
		m.tsel = min(m.tsel+1, max(0, len(m.rows())-1))
		return m, nil, true
	case "p":
		m.tsel = max(0, m.tsel-1)
		return m, nil, true
	case "space":
		if row, ok := m.selected(); ok && m.pane == paneTests {
			if m.marks == nil {
				m.marks = map[string]bool{}
			}
			m.marks[row.Name] = !m.marks[row.Name]
			m.tsel = min(m.tsel+1, max(0, len(m.rows())-1))
			return m, nil, true
		}
	case "R":
		names := m.markedNames()
		if row, ok := m.selected(); len(names) == 0 && ok {
			names = []string{row.Name}
		}
		if len(names) > 0 {
			nm, cmd := m.runTests(names)
			return nm, cmd, true
		}
	case "F":
		var failed []string
		if r != nil {
			for _, res := range r.results {
				if isFailure(&res) {
					failed = append(failed, res.Name)
				}
			}
		}
		if len(failed) == 0 {
			m.Notice = "no failing tests to rerun"
			return m, nil, true
		}
		nm, cmd := m.runTests(failed)
		return nm, cmd, true
	case "d":
		if row, ok := m.selected(); ok && r != nil && row.Res != nil && row.Res.Verdict != runner.AC {
			r.diff, r.diffInit = true, false
		}
		if r != nil && r.overall == runner.CE {
			r.diff = true // full compiler output
		}
		return m, nil, r != nil
	}
	return m, nil, false
}

// markedNames are the marked tests in list order.
func (m Model) markedNames() (names []string) {
	for _, row := range m.allRows() {
		if m.marks[row.Name] {
			names = append(names, row.Name)
		}
	}
	return
}

// markCol is the marker column of a test row: * if marked for a partial run.
func (m Model) markCol(name string) string {
	if m.marks[name] {
		return "*"
	}
	return " "
}

// tag is "lang, mode" (just the mode when no language is configured).
func (m Model) tag() string {
	if l := m.lang(); l != "" {
		return l + ", " + m.mode()
	}
	return m.mode()
}

// testsPanel renders the Tests panel lines.
func (m Model) testsPanel() []string {
	st := m.styles()
	r := m.run
	if r == nil {
		return []string{st.Dim.Render(m.kx(fmt.Sprintf("Tests [%s]: press {problem.run_tests} to run (samples and custom tests), {problem.cycle_mode} mode, {problem.language} language", m.tag())))}
	}
	if r.failedOnly {
		list, _ := m.testRowLines(m.rows())
		return append([]string{st.Accent.Render(m.testsTitle())}, list...)
	}
	head := m.testsTitle()
	switch {
	case r.running:
		head += "  running..."
	case r.overall != "":
		head += "  " + m.verdictStyle(r.overall)
	}
	lines := append([]string{st.Accent.Render(head)}, m.testCompileLines(r.compile)...)
	var maxMS int
	var maxMB float64
	passed := 0
	for i, res := range r.results {
		lines = append(lines, m.resultLine(st, i, res))
		maxMS, maxMB = max(maxMS, res.TimeMS), max(maxMB, res.MemoryMB)
		if res.Verdict == runner.AC {
			passed++
		}
	}
	if !r.running && len(r.results) > 0 {
		lines = append(lines, st.Dim.Render(fmt.Sprintf("  %d/%d AC  max %d ms  max %.1f MB   n/p select  d diff  f full  space mark  R run marked  F rerun failed", passed, max(r.total, len(r.results)), maxMS, maxMB)))
	}
	return lines
}

// testCompileLines shows the compile output: one line when it is a status, else its first line tagged CE.
func (m Model) testCompileLines(compile string) []string {
	if compile == "" {
		return nil
	}
	var lines []string
	for i, l := range strings.Split(strings.TrimRight(compile, "\n"), "\n") {
		if i == 0 && (compile == "compiling..." || strings.HasPrefix(compile, "ok")) {
			return append(lines, "  compile: "+compile)
		}
		if i == 0 {
			lines = append(lines, "  compile: "+m.verdictStyle("CE"))
		}
		lines = append(lines, "    "+clean(l))
	}
	return lines
}

// resultLine is one test row: verdict, time, memory and the mismatch or note when there is one.
func (m Model) resultLine(st theme.Styles, i int, res runner.Result) string {
	cur := "  "
	if i == m.tsel {
		cur = st.Accent.Render("> ")
	}
	line := fmt.Sprintf("%s%s%-10s %s %6d ms %7.1f MB", cur, m.markCol(res.Name), res.Name, m.verdictStyle(res.Verdict), res.TimeMS, res.MemoryMB)
	if res.Mismatch != nil {
		line += fmt.Sprintf("  line %d col %d: want %q got %q", res.Mismatch.Line, res.Mismatch.Col, clean(clip(res.Mismatch.Want, 20)), clean(clip(res.Mismatch.Got, 20)))
	} else if d := res.Detail(); d != "" {
		line += "  " + clean(d)
	} else if res.Note != "" {
		line += "  " + clean(res.Note)
	}
	return line
}

func clip(s string, n int) string {
	if r := []rune(s); len(r) > n {
		return string(r[:n]) + "…"
	}
	return s
}

func (m Model) verdictStyle(v string) string {
	st := m.styles()
	switch v {
	case runner.AC:
		return st.Ac.Render(fmt.Sprintf("%-3s", v))
	case runner.Unk:
		return st.Unk.Render(fmt.Sprintf("%-3s", v))
	}
	return st.Wa.Render(fmt.Sprintf("%-3s", v))
}

// cell returns line i of ls, padded or clipped to w columns.
func cell(ls []string, i, w int) string {
	s := ""
	if i < len(ls) {
		s = ls[i]
	}
	r := []rune(s)
	if len(r) > w {
		r = append(r[:w-1], '…')
	}
	return string(r) + strings.Repeat(" ", max(0, w-len(r)))
}
