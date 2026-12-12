package tui

import (
	"fmt"
	"image"
	"math"
	"os"
	"path/filepath"
	"runtime"
	"strings"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/img"
	"github.com/moneytosms/verd/internal/scrape"
)

// The inspector is separate from statement scrolling and editor focus. Keep
// only the visible region, not a full zoomed bitmap.
type diagramView struct {
	urls        []string
	index, zoom int
	center      image.Point
	crop        image.Rectangle
	size        image.Point
	lines       []string
	status      string
	native      bool
}

func (m Model) inspectDiagram() Model {
	if m.imgMode() == img.Off {
		m.Notice = "Images are off. Enable Images in Settings to inspect diagrams."
		return m
	}
	if m.detail == nil {
		return m
	}
	d := &diagramView{zoom: 1}
	seen := make(map[string]bool)
	for _, u := range scrape.ImageURLs(m.detail.Statement) {
		if u != "" && m.imgs[u] != nil && !seen[u] {
			seen[u] = true
			d.urls = append(d.urls, u)
		}
	}
	if len(d.urls) == 0 {
		m.Notice = m.kx("No diagram loaded. Press {problem.open_browser} for the original problem.")
		return m
	}
	m.diagram = d
	d.center = middle(m.imgs[d.urls[0]].Bounds())
	return m
}

func middle(r image.Rectangle) image.Point { return r.Min.Add(r.Size().Div(2)) }

// diagramWindow preserves the diagram's proportions given the terminal's
// approximate 1:2 cells. Pan is clamped in source pixels, independent of zoom.
func diagramWindow(b image.Rectangle, center image.Point, zoom, w, h int) (image.Rectangle, image.Point) {
	width, height := min(256, max(1, w)), min(128, max(1, h-2))
	scale := min(float64(width)/float64(b.Dx()), float64(height*2)/float64(b.Dy())) * float64(zoom)
	cols := max(1, min(width, int(math.Round(float64(b.Dx())*scale))))
	rows := max(1, min(height, int(math.Round(float64(b.Dy())*scale/2))))
	cw := min(b.Dx(), max(1, int(math.Round(float64(width)/scale))))
	ch := min(b.Dy(), max(1, int(math.Round(float64(height*2)/scale))))
	x := max(b.Min.X, min(center.X-cw/2, b.Max.X-cw))
	y := max(b.Min.Y, min(center.Y-ch/2, b.Max.Y-ch))
	return image.Rect(x, y, x+cw, y+ch), image.Pt(cols, rows)
}

type diagramCrop struct {
	image.Image
	rect image.Rectangle
}

func (c diagramCrop) Bounds() image.Rectangle { return c.rect }

// prepareDiagram runs only after Update. View never encodes a new image,
// and unrelated ticks reuse the previous render.
func (m Model) prepareDiagram() Model {
	d := m.diagram
	u := d.urls[d.index]
	pic := m.imgs[u]
	if pic == nil || !m.viewing() || m.imgMode() == img.Off {
		m.diagram = nil
		return m
	}
	b := pic.Bounds()
	crop, size := diagramWindow(b, d.center, d.zoom, m.width, m.height)
	native := m.imgMode() == img.Kitty
	d.center = middle(crop)
	if d.native == native && d.crop == crop && d.size == size && (!native || m.imgSent[u] == (image.Point{})) {
		return m
	}
	d.crop, d.size, d.native = crop, size, native
	if native {
		id := img.ID(u)
		if _, sent := m.imgSent[u]; !sent {
			m.rawOut += img.Transmit(id, pic)
		}
		m.rawOut += img.PlaceRegion(id, b, crop, size.X, size.Y)
		m.imgSent[u] = image.Point{} // restore the inline placement on exit
		d.lines = img.Placeholders(id, size.X, size.Y)
	} else {
		var part image.Image = diagramCrop{pic, crop}
		if si, ok := pic.(interface {
			SubImage(image.Rectangle) image.Image
		}); ok {
			part = si.SubImage(crop)
		}
		d.lines = img.BlockLines(part, size.X, size.Y)
	}
	return m
}

func (m Model) diagramScreen() string {
	d := m.diagram
	st := m.styles()
	w, h := max(1, m.width), max(1, m.height)
	b := m.imgs[d.urls[d.index]].Bounds()
	label := fmt.Sprintf("Diagram %d/%d   %d×%d   %d×", d.index+1, len(d.urls), b.Dx(), b.Dy(), d.zoom)
	if d.status != "" {
		label = d.status
	}
	lines := make([]string, h)
	lines[0] = st.Accent.Render(fit(label, w))
	x, y := max(0, (w-d.size.X)/2), 1+max(0, (h-2-d.size.Y)/2)
	for i, line := range d.lines {
		if i+y >= h-1 {
			break
		}
		lines[i+y] = strings.Repeat(" ", x) + line
	}
	if h > 1 {
		hint := "Esc back  +/- zoom  O PNG  arrows pan  0 fit"
		if len(d.urls) > 1 {
			hint += "   [ ] image"
		}
		lines[h-1] = st.Dim.Render(fit(hint, w))
	}
	return strings.Join(lines, "\n")
}

type diagramOpened struct {
	view  *diagramView
	index int
	err   error
}

func (m Model) diagramKey(k string) (tea.Model, tea.Cmd) {
	d := m.diagram
	d.status = ""
	stepX, stepY := max(1, d.crop.Dx()/5), max(1, d.crop.Dy()/5)
	switch k {
	case "esc", "D", "q":
		m.diagram = nil
		return m.rerender(), nil
	case "ctrl+c":
		return m.stopTests(), tea.Quit
	case "+", "=":
		d.zoom = min(32, d.zoom*2)
	case "-":
		d.zoom = max(1, d.zoom/2)
	case "left", "h":
		d.center.X -= stepX
	case "right", "l":
		d.center.X += stepX
	case "up", "k":
		d.center.Y -= stepY
	case "down", "j":
		d.center.Y += stepY
	case "0", "[", "]":
		if k == "[" {
			d.index = (d.index + len(d.urls) - 1) % len(d.urls)
		}
		if k == "]" {
			d.index = (d.index + 1) % len(d.urls)
		}
		d.zoom, d.crop = 1, image.Rectangle{}
		d.center = middle(m.imgs[d.urls[d.index]].Bounds())
	case "o", "O":
		open := m.deps.OpenURL
		if open == nil || (runtime.GOOS == "linux" && os.Getenv("DISPLAY") == "" && os.Getenv("WAYLAND_DISPLAY") == "" && os.Getenv("WSL_DISTRO_NAME") == "") {
			d.status = "No graphical viewer available. Use + and arrows to inspect here."
			return m, nil
		}
		i := d.index
		pic := m.imgs[d.urls[i]]
		d.status = "Preparing full-resolution PNG…"
		return m, func() tea.Msg {
			local, err := img.PreviewURL(filepath.Join(config.CacheDir(), "diagram-previews"), pic)
			if err == nil {
				err = open(local)
			}
			return diagramOpened{d, i, err}
		}
	}
	return m, nil
}
