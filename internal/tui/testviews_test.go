package tui

import (
	"fmt"
	"strings"
	"testing"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/embed"
	"github.com/moneytosms/verd/internal/runner"
)

func longTestModel(t *testing.T) Model {
	t.Helper()
	m := splitModel(t, Deps{Mouse: true, WheelLines: 3})
	var input strings.Builder
	for i := 1; i <= 80; i++ {
		fmt.Fprintf(&input, "case-%03d\n", i)
	}
	m.cases[0].Input = input.String()
	return m
}

func TestFullScrollIsBoundedAtBottom(t *testing.T) {
	m := longTestModel(t)
	m, _ = send(m, "f")
	m, _ = send(m, "G")
	bottom, atBottom := m.fullOff, plain(m)
	if bottom <= 0 || bottom > 90 {
		t.Fatalf("stored offset %d", bottom)
	}
	for range 10 {
		m, _ = send(m, "j")
	}
	if m.fullOff != bottom {
		t.Fatalf("overshot: got %d want %d", m.fullOff, bottom)
	}
	m, _ = send(m, "k")
	if m.fullOff != bottom-1 || plain(m) == atBottom {
		t.Fatal("k must move up immediately after G and repeated j")
	}
	nm, _ := m.Update(tea.WindowSizeMsg{Width: 140, Height: 120})
	m = nm.(Model)
	if m.fullOff != 0 {
		t.Fatalf("content fits after resize: %d", m.fullOff)
	}
	m, _ = send(m, "j")
	if m.fullOff != 0 {
		t.Fatal("short content must not scroll")
	}
}

func TestDetailScrollIsBoundedAtBottom(t *testing.T) {
	for _, width := range []int{80, 140} {
		m := longTestModel(t)
		nm, _ := m.Update(tea.WindowSizeMsg{Width: width, Height: 30})
		m = nm.(Model)
		m, _ = send(m, "tab")
		m, _ = send(m, "tab")
		m, _ = send(m, "G")
		bottom := m.detScroll
		if bottom <= 0 || bottom > 90 {
			t.Fatalf("width %d: invalid detScroll=%d", width, bottom)
		}
		nm, _ = m.Update(tea.MouseWheelMsg{X: width - 5, Y: 22, Button: tea.MouseWheelDown})
		m = nm.(Model)
		if m.detScroll != bottom {
			t.Fatal("wheel scrolled past the last line")
		}
		atBottom := plain(m)
		m, _ = send(m, "k")
		if m.detScroll != bottom-1 || plain(m) == atBottom {
			t.Fatalf("width %d: k did not move the output", width)
		}
	}
}

func TestCompactTestTabsWithEmbeddedEditor(t *testing.T) {
	m := splitModel(t, Deps{Mouse: true, WheelLines: 3, Customs: func(cf.Problem) ([]Case, error) {
		return []Case{{Name: "custom-1", Input: "my-input", Want: "my-output"}}, nil
	}})
	nm, _ := m.Update(tea.WindowSizeMsg{Width: 140, Height: 32})
	nm, _ = nm.Update(embed.OpenedMsg{Term: startTerm(t, "exec cat")})
	nm, _ = nm.Update(tea.KeyPressMsg{Code: '\\', Mod: tea.ModCtrl})
	m = nm.(Model)
	mustHave(t, plain(m), "[Statement]", "Divide the watermelon")
	m, _ = send(m, "tab")
	mustHave(t, plain(m), "[Tests]", "custom-1")
	m, _ = send(m, "j")
	if m.tsel != 1 {
		t.Fatal("j must select the next test inside a compact editor split")
	}
	m, _ = send(m, "tab")
	mustHave(t, plain(m), "[Output]", "my-input", "my-output")
	nm, _ = m.Update(tea.MouseClickMsg{X: 2, Y: m.contentTop(), Button: tea.MouseLeft})
	mustHave(t, plain(nm.(Model)), "[Statement]")
}

func TestJumpFailureSkipsPassedUnjudgedAndUnrun(t *testing.T) {
	m := longTestModel(t)
	m.cases = []Case{{Name: "passed"}, {Name: "wrong"}, {Name: "unjudged"}, {Name: "not-run"}, {Name: "timeout"}}
	m.run = &testRun{results: []runner.Result{{Name: "passed", Verdict: runner.AC}, {Name: "wrong", Verdict: runner.WA}, {Name: "unjudged", Verdict: runner.Unk}, {Name: "timeout", Verdict: runner.TLE}}}
	m, _ = send(m, "]")
	if m.tsel != 1 || m.pane != paneDetail {
		t.Fatalf("first failure: selection=%d pane=%d", m.tsel, m.pane)
	}
	m, _ = send(m, "f")
	for _, step := range []struct {
		key  string
		want int
	}{{"]", 4}, {"]", 1}, {"[", 4}, {"[", 1}} {
		m, _ = send(m, step.key)
		if !m.full || m.tsel != step.want {
			t.Fatalf("%s selected %d, want %d", step.key, m.tsel, step.want)
		}
	}
	m.run = nil
	m, _ = send(m, "]")
	if m.Notice != "no failing tests" || m.tsel != 1 {
		t.Fatal("missing empty state")
	}
}

func TestDiffWheelClampsAndReverses(t *testing.T) {
	m := longTestModel(t)
	m.run = &testRun{diff: true, results: []runner.Result{{Name: "sample-1", Verdict: runner.WA, Expected: m.cases[0].Input, Output: "oops"}}}
	_ = plain(m)
	for range 45 {
		nm, _ := m.Update(tea.MouseWheelMsg{Button: tea.MouseWheelDown})
		m = nm.(Model)
	}
	before := plain(m)
	m, _ = send(m, "k")
	if before == plain(m) {
		t.Fatal("k did not move after wheel overscroll in diff")
	}
}

func TestDiffJumpBetweenFailures(t *testing.T) {
	m := longTestModel(t)
	m.cases = []Case{{Name: "wrong"}, {Name: "pass"}, {Name: "timeout"}, {Name: "unrun"}}
	m.run = &testRun{results: []runner.Result{
		{Name: "wrong", Verdict: runner.WA, Expected: m.cases[0].Input, Output: "oops"},
		{Name: "pass", Verdict: runner.AC},
		{Name: "timeout", Verdict: runner.TLE, Input: "slow input"},
	}}
	m, _ = send(m, "d")
	m, _ = send(m, "j")
	m, _ = send(m, "]")
	if !m.run.diff || m.tsel != 2 || m.run.diffOff != 0 {
		t.Fatalf("diff did not advance to timeout: %s", plain(m))
	}
	mustHave(t, plain(m), "slow input")
	m, _ = send(m, "[")
	mustHave(t, plain(m), "Diff: wrong", "oops")
	m, _ = send(m, "esc")
	if m.run.diff || m.tsel != 0 {
		t.Fatal("did not keep current failure after closing")
	}
}

func TestMissingOutputIsCounted(t *testing.T) {
	m := longTestModel(t)
	m.cases = []Case{{Name: "wrong", Want: "a\nb\nc\n"}}
	m.run = &testRun{results: []runner.Result{
		{Name: "wrong", Verdict: runner.WA, Expected: "a\nb\nc\n", Output: "a\n", Mismatch: &runner.Mismatch{Line: 2, Col: 1, Want: "b"}},
	}}
	m, _ = send(m, "f")
	mustHave(t, plain(m), "2/3 lines differ")
}
