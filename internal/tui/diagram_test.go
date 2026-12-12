package tui

import (
	"bytes"
	"github.com/moneytosms/verd/internal/config"
	"image"
	"image/color"
	"image/png"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

const diagramFixtureURL = "https://codeforces.com/foo.png"

func TestDiagramInspector(t *testing.T) {
	m := diagramModel(t, "blocks", 321, 159)
	m.scroll = 1
	m, _ = send(m, "D")
	if m.diagram == nil || m.diagram.crop != m.imgs[diagramFixtureURL].Bounds() || len(m.diagram.urls) != 1 {
		t.Fatalf("fit: %+v", m.diagram)
	}
	m, _ = send(m, "+")
	r := m.diagram.crop
	if r.Dx() >= 321 {
		t.Fatal(r)
	}
	for range 12 {
		m, _ = send(m, "l")
	}
	if m.diagram.crop.Max.X != 321 {
		t.Fatal(m.diagram.crop)
	}
	m, _ = send(m, "h")
	if m.diagram.crop.Max.X >= 321 {
		t.Fatal("pan stuck at edge")
	}
	m, _ = send(m, "0")
	if m.diagram.crop != m.imgs[diagramFixtureURL].Bounds() {
		t.Fatal("did not reset")
	}
	m, _ = send(m, "o")
	if !strings.Contains(m.View().Content, "No graphical") {
		t.Fatal("missing headless fallback")
	}
	m, _ = send(m, "esc")
	if m.diagram != nil || m.scroll != 1 {
		t.Fatalf("lost reading position: %d", m.scroll)
	}
}
func TestDiagramKittyRestore(t *testing.T) {
	m := diagramModel(t, "kitty", 960, 960)
	before := m.imgSent[diagramFixtureURL]
	m, _ = send(m, "D")
	m, _ = send(m, "+")
	if m.imgSent[diagramFixtureURL] != (image.Point{}) || !strings.Contains(m.View().Content, "\U0010eeee") || m.diagram.crop.Dy() >= 960 {
		t.Fatal("no native zoom")
	}
	m, _ = send(m, "esc")
	if m.imgSent[diagramFixtureURL] != before {
		t.Fatal("inline placement not restored")
	}
}
func TestDiagramOpenDecodedPixels(t *testing.T) {
	src := image.NewNRGBA(image.Rect(0, 0, 321, 159))
	src.SetNRGBA(320, 158, color.NRGBA{R: 255, A: 128})
	src.SetNRGBA(1, 2, color.NRGBA{B: 40, A: 255})
	openPreviewFixture(t, src)
}
func openPreviewFixture(t *testing.T, src image.Image) []byte {
	t.Helper()
	t.Setenv("DISPLAY", ":mock")
	t.Setenv("XDG_CACHE_HOME", filepath.Join(t.TempDir(), "cache dir"))
	m := diagramModel(t, "blocks", src.Bounds().Dx(), src.Bounds().Dy())
	m.imgs[diagramFixtureURL] = src
	var target string
	m.deps.OpenURL = func(s string) error { target = s; return nil }
	m, _ = send(m, "D")
	m, _ = send(m, "+")
	m, cmd := send(m, "O")
	if cmd == nil {
		t.Fatal("missing command")
	}
	m.Update(cmd())
	u, err := url.Parse(target)
	if err != nil || u.Scheme != "file" || u.Host != "" || filepath.Dir(u.Path) != filepath.Join(config.CacheDir(), "diagram-previews") || filepath.Ext(u.Path) != ".png" {
		t.Fatalf("target %q", target)
	}
	st, err := os.Stat(u.Path)
	if err != nil || st.Mode().Perm() != 0600 {
		t.Fatalf("permissions: %v, %v", st, err)
	}
	raw, err := os.ReadFile(u.Path)
	if err != nil {
		t.Fatal(err)
	}
	got, err := png.Decode(bytes.NewReader(raw))
	if err != nil || got.Bounds() != src.Bounds() {
		t.Fatal("wrong dimensions or invalid PNG")
	}
	for p := range src.Bounds().Dy() {
		for q := range src.Bounds().Dx() {
			if color.NRGBAModel.Convert(got.At(q, p)) != color.NRGBAModel.Convert(src.At(q, p)) {
				t.Fatalf("pixel mismatch at %d,%d", q, p)
			}
		}
	}
	return raw
}

func TestDiagramSwitchAndHint(t *testing.T) {
	for _, mode := range []string{"blocks", "kitty"} {
		m := diagramModel(t, mode, 259, 125)
		if !strings.Contains(strings.Join(m.body, ""), "D inspect diagram") {
			t.Fatal("missing image hint in " + mode)
		}
		m.detail.Statement = strings.Replace(m.detail.Statement, "/foo.png", "/bar.png", 1)
		m.imgs["https://codeforces.com/bar.png"] = image.NewGray(image.Rect(0, 0, 320, 160))
		m, _ = send(m, "D")
		m, _ = send(m, "+")
		m, _ = send(m, "]")
		if m.diagram.index != 1 || m.diagram.zoom != 1 || m.diagram.crop != m.imgs[diagramFixtureURL].Bounds() {
			t.Fatal("stale diagram geometry")
		}
		m, _ = send(m, "[")
		if m.diagram.index != 0 || m.diagram.crop.Dx() != 320 {
			t.Fatal("previous diagram not restored")
		}
	}
}
