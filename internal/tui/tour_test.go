package tui

import (
	"strings"
	"testing"

	tea "charm.land/bubbletea/v2"
	xansi "github.com/charmbracelet/x/ansi"
	"github.com/moneytosms/verd/internal/session"
)

func TestTourRestartAndReturn(t *testing.T) {
	m := listModel()
	m.cursor = 7
	for _, key := range []string{"5", "/", "t", "o", "u", "r", "enter"} {
		m, _ = send(m, key)
	}
	if settingDefs[m.setSel].key != "restart_tour" {
		t.Fatal("cannot find tour in settings", plain(m))
	}
	before := plain(m)
	m, _ = send(m, "enter")
	mustHave(t, plain(m), "Tour 1/", "Find a problem", "Back", "Next", "Skip")
	for i, step := range tourSteps {
		if m.tour != i+1 {
			t.Fatal("step", m.tour)
		}
		mustHave(t, plain(m), step.title)
		if step.setting != "" {
			mustHave(t, strings.Split(plain(m), "\n")[2], step.setting)
		}
		if i > 0 {
			k, _ := keyPress("left")
			mm, _ := m.Update(k)
			if mm.(Model).tour != i {
				t.Fatal("back")
			}
			m, _ = send(mm.(Model), "enter")
		}
		m, _ = send(m, "enter")
	}
	if m.tour != 0 || m.cursor != 7 || before != plain(m) {
		t.Fatal("tour changed settings or selection", plain(m))
	}
	m, _ = send(m, "enter")
	m, _ = send(m, "esc")
	if m.tour != 0 || before != plain(m) {
		t.Fatal("skip did not restore Settings")
	}
}

func TestTourPaletteAndInputIsolation(t *testing.T) {
	m := listModel()
	m.cursor = 3
	initial := plain(m)
	m = m.openPalette()
	m.pal.q = "restart tour"
	m, _ = send(m, "enter")
	if m.tour != 1 || m.tab != 0 {
		t.Fatal("missing palette action")
	}
	for _, key := range []string{"5", "e", "t", "/", "?"} {
		var cmd tea.Cmd
		m, cmd = send(m, key)
		if cmd != nil || m.tour != 1 {
			t.Fatal("tour leaked key", key)
		}
	}
	m = wheel(m, 1, 4, false)
	m, _ = click(m, 1, 1)
	reply := make(chan error, 1)
	if got, _ := m.Update(BrowserOpen{Problem: m.Problems[0], Reply: reply}); got.(Model).open != nil || got.(Model).tour != 1 || <-reply == nil {
		t.Fatal("browser interrupted tour")
	}
	m, _ = send(m, "q")
	if initial != plain(m) {
		t.Fatal("preview altered catalog")
	}
	m = m.startTour().applySession(Data{Session: &session.Session{ContestID: 3}})
	if m.tour != 0 || m.startTour().tour != 0 {
		t.Fatal("tour visible during contest")
	}
}

func TestTourMouseAndSizes(t *testing.T) {
	for _, b := range []string{"none", "rounded", "ascii"} {
		for _, width := range []int{32, 56, 80, 120} {
			m := listModel().startTour()
			m.cfgVals["border"] = b
			m.width, m.height = width, 18
			for _, step := range []struct {
				label string
				want  int
			}{{"Next", 2}, {"Back", 1}, {"Skip", 0}} {
				lines := strings.Split(plain(m), "\n")
				if len(lines) > m.height {
					t.Fatal("vertical overflow")
				}
				found := false
				for y, row := range lines {
					if xansi.StringWidth(row) > width {
						t.Fatal("horizontal overflow", row)
					}
					if i := strings.Index(row, step.label); i >= 0 {
						m, _ = click(m, xansi.StringWidth(row[:i]), y)
						found = true
						break
					}
				}
				if !found || m.tour != step.want {
					t.Fatalf("%s at %d: click %s got step %d\n%s", b, width, step.label, m.tour, strings.Join(lines, "\n"))
				}
			}
		}
	}
}
