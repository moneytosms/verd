package tui

import (
	"context"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/scrape"
	"strings"
	"testing"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/runner"
)

func failureListModel(t *testing.T, width int) Model {
	t.Helper()
	m := splitModel(t, Deps{Mouse: true, WheelLines: 3})
	nm, _ := m.Update(tea.WindowSizeMsg{Width: width, Height: 32})
	m = nm.(Model)
	m.cases = []Case{{Name: "passed"}, {Name: "wrong", Input: "case A"}, {Name: "unjudged"}, {Name: "not-run"}, {Name: "timeout", Input: "case B"}}
	m.run = &testRun{total: 5, overall: runner.WA, compile: "ok", results: []runner.Result{
		{Name: "passed", Verdict: runner.AC}, {Name: "timeout", Verdict: runner.TLE}, {Name: "wrong", Verdict: runner.WA}, {Name: "unjudged", Verdict: runner.Unk},
	}}
	return m
}

func TestFailureListKeyboardAndMouse(t *testing.T) {
	for _, width := range []int{70, 140} {
		m := failureListModel(t, width)
		m, _ = send(m, "!")
		out := plain(m)
		mustHave(t, out, "Failed (2)", "wrong", "timeout", "1/5 AC")
		mustLack(t, out, "passed", "unjudged", "not-run")
		if m.pane != paneTests {
			t.Fatal("filter must reveal Tests")
		}
		m, _ = send(m, "j")
		if row, ok := m.selected(); !ok || row.Name != "timeout" {
			t.Fatal("wrong failure selected")
		}
		m, _ = send(m, "f")
		mustHave(t, plain(m), "case B")
		m, _ = send(m, "p")
		mustHave(t, plain(m), "case A")
		m, _ = send(m, "esc")
		x, y := 3, m.contentTop()+4 // tab strip, border, compile, first test, second test
		if g, ok := m.splitGeom(); ok {
			x, y = g.lw+3, m.contentTop()+g.infoH+3
		}
		nm, _ := m.Update(tea.MouseClickMsg{X: x, Y: y, Button: tea.MouseLeft})
		m = nm.(Model)
		if row, ok := m.selected(); !ok || row.Name != "timeout" {
			t.Fatalf("wrong mouse selection at %d: %s", width, plain(m))
		}
		m, _ = send(m, "esc")
		if m.open == nil || m.tsel != 4 || len(m.rows()) != 5 {
			t.Fatalf("Esc did not restore selected case %d", m.tsel)
		}
		mustHave(t, plain(m), "passed", "not-run")
		m, _ = send(m, "esc")
		if m.open != nil {
			t.Fatal("second Esc should close problem")
		}
	}
}

func TestFailureListEmptyAndCompileError(t *testing.T) {
	m := failureListModel(t, 70)
	m.run.results = m.run.results[:1]
	m.run.overall = "partial"
	m.tsel = 3
	m, _ = send(m, "!")
	mustHave(t, plain(m), "No failed tests", "1/5 AC", "partial")
	m, _ = send(m, "!")
	if m.tsel != 3 {
		t.Fatal("empty filter lost selection")
	}
	m.run = &testRun{overall: runner.CE, compile: "main.cpp:7: bad type"}
	m, _ = send(m, "!")
	mustHave(t, plain(m), "main.cpp:7: bad type")
	mustLack(t, plain(m), "No failed tests")
	m, _ = send(m, "d")
	mustHave(t, plain(m), "Compile error")
}

func TestFailureListManagerAndCopy(t *testing.T) {
	m := failureListModel(t, 140)
	m, _ = send(m, "!")
	m, _ = send(m, "j")
	_, text := m.copyText()
	mustHave(t, text, "wrong", "timeout")
	mustLack(t, text, "passed", "unjudged")
	m, _ = send(m, "T")
	if m.tm == nil || m.tm.sel != 4 || len(m.rows()) != 5 {
		t.Fatal("test manager opened on wrong case")
	}
}

func TestFailureListAfterSourceEdit(t *testing.T) {
	m := failureListModel(t, 140)
	m, _ = send(m, "!")
	m, _ = send(m, "j")
	ch := make(chan runner.Event, 2)
	ch <- runner.Event{Kind: runner.CompileFinished, SuiteKey: "new-source", TestCount: 5}
	ch <- runner.Event{Kind: runner.Done, Verdict: runner.AC}
	close(ch)
	m, cmd := m.attachRun(ch)
	for cmd != nil {
		m, cmd = step(t, m, cmd)
	}
	if m.tsel != 4 || len(m.rows()) != 5 {
		t.Fatal("new run retained stale filter or moved selection")
	}
	mustLack(t, plain(m), "Failed (2)")
}

func TestFailureListRerun(t *testing.T) {
	m := failureListModel(t, 140)
	var only string
	m.deps.Tests = func(_ context.Context, _ cf.Problem, _ *scrape.Detail, o RunOpts) (<-chan runner.Event, error) {
		only = strings.Join(o.Only, ",")
		ch := make(chan runner.Event, 3)
		for _, name := range o.Only {
			ch <- runner.Event{Kind: runner.TestFinished, Result: runner.Result{Name: name, Verdict: runner.AC}}
		}
		ch <- runner.Event{Kind: runner.Done, Verdict: runner.AC}
		close(ch)
		return ch, nil
	}
	m, _ = send(m, "!")
	m, cmd := send(m, "F")
	if only != "timeout,wrong" || m.run.failedOnly {
		t.Fatalf("unexpected rerun %q, filtered %v", only, m.run.failedOnly)
	}
	m, _ = send(m, "!")
	if m.run.failedOnly {
		t.Fatal("enabled during active run")
	}
	for cmd != nil {
		m, cmd = step(t, m, cmd)
	}
	m, _ = send(m, "!")
	if !m.run.failedOnly || len(m.rows()) != 0 {
		t.Fatal("stale failures after rerun")
	}
}
