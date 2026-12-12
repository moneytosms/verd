package tui

import (
	"image"
	"strings"
	"testing"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/scrape"
)

func diagramModel(t *testing.T, mode string, w, h int) Model {
	t.Helper()
	p := cf.Problem{ContestID: 1, Index: "A", Name: "Diagram"}
	fetches := 0
	m := New([]cf.Problem{p}, "", Deps{
		Load: func(cf.Problem, bool) (*scrape.Detail, error) {
			return &scrape.Detail{Statement: `<div class="problem-statement"><p>Before</p><img src="/foo.png"><img src="/foo.png"><p>After</p></div>`}, nil
		},
		FetchImage: func(url string) (image.Image, error) { fetches++; return image.NewGray(image.Rect(0, 0, w, h)), nil },
	})
	m.cfgVals["images"] = mode
	nm, _ := m.Update(tea.WindowSizeMsg{Width: 170, Height: 32})
	m, cmd := send(nm.(Model), "enter")
	m = drain(t, m, cmd)
	if fetches != 1 {
		t.Fatalf("%d fetches for the same diagram", fetches)
	}
	return m
}

func TestKittyHeightOnlyResizeRestoresPlacement(t *testing.T) {
	m := diagramModel(t, "kitty", 960, 960)
	url := "https://codeforces.com/foo.png"
	first := m.imgSent[url]
	if first.X == 0 || first.Y == 0 || !strings.Contains(strings.Join(m.body, ""), "\U0010eeee") {
		t.Fatal("missing Kitty placement in statement")
	}
	if m = m.rerender(); m.rawOut != "" {
		t.Fatal("unchanged size should not upload or place")
	}
	// Growing only the height, then going back to the original size, must
	// update the current placement in both directions without another PNG.
	for _, height := range []int{60, 32} {
		m.height = height
		m = m.rewrap()
		if !strings.Contains(m.rawOut, "a=p,U=1,") || !strings.Contains(m.rawOut, ",p=1,") || strings.Contains(m.rawOut, "a=t,") {
			t.Fatalf("resize: %.100q", m.rawOut)
		}
		size := m.imgSent[url]
		if height == 60 && size.Y <= first.Y || height == 32 && size != first {
			t.Fatalf("height %d: %v vs %v", height, size, first)
		}
		m.rawOut = ""
	}
}

func TestBlocksReuseRasterAndFitNewHeight(t *testing.T) {
	m := diagramModel(t, "blocks", 320, 160)
	url := "https://codeforces.com/foo.png"
	old := m.imgBlocks[url]
	if old.size.X <= 40 || old.size.Y <= 10 {
		t.Fatalf("diagram still shrunk for native cells: %v", old.size)
	}
	m = m.rerender()
	if &m.imgBlocks[url].lines[0] != &old.lines[0] {
		t.Fatal("unchanged picture resampled")
	}
	nm, _ := m.Update(tea.WindowSizeMsg{Width: 170, Height: 20})
	m = nm.(Model)
	if got := m.imgBlocks[url].size; got.Y >= old.size.Y {
		t.Fatalf("did not respond to height-only resize: %v -> %v", old.size, got)
	}
	m.resetDiagrams()
	if len(m.imgBlocks) > 0 || len(m.imgs) > 0 {
		t.Fatal("held onto a previous problem's diagrams")
	}
}
