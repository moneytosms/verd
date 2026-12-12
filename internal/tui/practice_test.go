package tui

import (
	"github.com/moneytosms/verd/internal/cf"
	"testing"
)

func TestPaletteAddsOnlyExplicitReview(t *testing.T) {
	m, _ := openWithTests(t, nil)
	m.deps.DefaultLang = "cpp"
	calls := 0
	m.deps.QueueRedo = func(p cf.Problem, lang string) error {
		calls++
		if p.Code() != "1A" || lang != "cpp" {
			t.Fatalf("%s %s", p.Code(), lang)
		}
		return nil
	}
	m = m.openPalette()
	m.pal.q = "redo queue"
	if matches := m.palMatches(); len(matches) == 0 || matches[0].group != "Practice" {
		t.Fatal("missing review action")
	}
	m, cmd := send(m, "enter")
	if cmd == nil || calls != 0 {
		t.Fatal("review write must be deferred")
	}
	m, _ = step(t, m, cmd)
	if calls != 1 || m.Notice != "1A added to verd redo" {
		t.Fatalf("queue count %d, notice: %s", calls, m.Notice)
	}
}
