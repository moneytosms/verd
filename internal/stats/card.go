package stats

import (
	"bytes"
	"encoding/xml"
	"errors"
	"fmt"
	"image"
	"image/color"
	"image/draw"
	"image/png"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"

	"golang.org/x/image/font"
	"golang.org/x/image/font/gofont/gobold"
	"golang.org/x/image/font/gofont/goregular"
	"golang.org/x/image/font/opentype"
	"golang.org/x/image/math/fixed"
)

type CardOptions struct {
	Format, Theme                   string
	CurrentDark                     bool
	IncludeProfile, IncludeProblems bool
}

const width, height = 1200, 700

// A shared scene keeps SVG, PNG and PDF aligned. No local paths, problem
// titles or user-defined markup are included in the exported scene.
type element struct {
	x, y, w, h, size int
	bold             bool
	fill             color.RGBA
	text, url        string
}
type scene []element

func rgb(v uint32) color.RGBA { return color.RGBA{uint8(v >> 16), uint8(v >> 8), uint8(v), 255} }

var safeHandle = regexp.MustCompile(`^[a-zA-Z0-9_.-]{1,24}$`)
var safeProblemURL = regexp.MustCompile(`^https://(codeforces\.com/problemset/problem/[1-9][0-9]*/[A-Z][A-Z0-9]{0,7}|cses\.fi/problemset/task/[1-9][0-9]*)$`)

func card(d Dashboard, o CardOptions) scene {
	bg, ink, muted, rule, accent, other := rgb(0xf8f8f4), rgb(0x142923), rgb(0x53655e), rgb(0xdce5dc), rgb(0x087454), rgb(0x3e66b6)
	if o.Theme == "dark" || o.Theme == "current" && o.CurrentDark {
		bg, ink, muted, rule, accent, other = rgb(0x101e1b), rgb(0xf1f5eb), rgb(0xa8bbb3), rgb(0x2a403a), rgb(0x8ae4b2), rgb(0xa5bfff)
	}
	var s scene
	rect := func(x, y, w, h int, c color.RGBA) {
		if w > 0 && h > 0 {
			s = append(s, element{x: x, y: y, w: w, h: h, fill: c})
		}
	}
	label := func(x, y, size int, bold bool, c color.RGBA, text string) {
		s = append(s, element{x: x, y: y, size: size, bold: bold, fill: c, text: text})
	}
	number := func(x, y, size int, n int, c color.RGBA) { label(x, y, size, true, c, fmt.Sprint(n)) }
	rect(0, 0, width, height, bg)
	rect(56, 38, 7, 24, accent)
	rect(67, 32, 7, 30, accent)
	rect(78, 24, 7, 38, accent)
	label(100, 62, 35, true, ink, "verd")
	label(212, 59, 18, true, muted, "SOLVED PROBLEMS")
	if o.IncludeProfile && safeHandle.MatchString(d.Handle) && strings.Trim(d.Handle, ".") != "" {
		url := "https://codeforces.com/profile/" + d.Handle
		label(505, 60, 20, true, accent, strings.TrimPrefix(url, "https://"))
		s[len(s)-1].url = url
	}
	rect(56, 91, 1088, 2, rule)
	label(56, 146, 23, false, muted, "Total solved")
	number(52, 248, 92, d.Total, ink)
	label(508, 146, 23, false, muted, "Codeforces")
	number(506, 238, 65, d.Codeforces, accent)
	label(876, 146, 23, false, muted, "CSES")
	number(874, 238, 65, d.CSES, other)
	rect(56, 285, 1088, 12, rule)
	if d.Total > 0 {
		n := 1088 * d.Codeforces / d.Total
		rect(56, 285, n, 12, accent)
		rect(56+n, 285, 1088-n, 12, other)
	}
	label(56, 365, 20, true, ink, "CODEFORCES BY RATING")
	var links []string
	if o.IncludeProblems {
		for _, p := range d.Problems {
			if len(links) < 6 && safeProblemURL.MatchString(p.URL) {
				links = append(links, p.URL)
			}
		}
	}
	chart := 855
	if len(links) > 0 {
		chart = 310
		label(630, 365, 20, true, ink, "SELECTED PROBLEMS")
		for i, url := range links {
			y := 407 + 38*i
			label(630, y, 18, false, accent, strings.TrimPrefix(url, "https://"))
			s[len(s)-1].url = url
		}
	}
	largest := 1
	for _, b := range d.Ratings {
		largest = max(largest, b.Count)
	}
	for i, b := range d.Ratings {
		y := 412 + 45*i
		label(56, y, 20, false, muted, b.Label)
		rect(210, y-14, chart, 12, rule)
		rect(210, y-14, b.Count*chart/largest, 12, accent)
		number(228+chart, y, 20, b.Count, ink)
	}
	rect(56, 634, 1088, 2, rule)
	label(56, 672, 18, false, muted, "Local cache   /   Codeforces accepts and CSES solved marks   /   Not verified per account")
	return s
}

func escaped(raw string) string {
	var b bytes.Buffer
	_ = xml.EscapeText(&b, []byte(raw))
	return b.String()
}

func (s scene) svg() []byte {
	var b bytes.Buffer
	fmt.Fprintf(&b, `<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d" font-family="Arial, sans-serif"><title>Verd solved Problems</title>`, width, height, width, height)
	for _, e := range s {
		hex := fmt.Sprintf("#%02x%02x%02x", e.fill.R, e.fill.G, e.fill.B)
		if e.size == 0 {
			fmt.Fprintf(&b, `<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>`, e.x, e.y, e.w, e.h, hex)
			continue
		}
		if e.url != "" {
			fmt.Fprintf(&b, `<a href="%s">`, escaped(e.url))
		}
		weight := 400
		if e.bold {
			weight = 700
		}
		fmt.Fprintf(&b, `<text x="%d" y="%d" font-size="%d" font-weight="%d" fill="%s">%s</text>`, e.x, e.y, e.size, weight, hex, escaped(e.text))
		if e.url != "" {
			b.WriteString("</a>")
		}
	}
	b.WriteString("</svg>\n")
	return b.Bytes()
}

var regular = sync.OnceValues(func() (*opentype.Font, error) { return opentype.Parse(goregular.TTF) })
var bold = sync.OnceValues(func() (*opentype.Font, error) { return opentype.Parse(gobold.TTF) })

func (s scene) raster() (*image.RGBA, error) {
	img := image.NewRGBA(image.Rect(0, 0, width, height))
	type key struct {
		size int
		bold bool
	}
	faces := map[key]font.Face{}
	defer func() {
		for _, f := range faces {
			f.Close()
		}
	}()
	for _, e := range s {
		src := image.NewUniform(e.fill)
		if e.size == 0 {
			draw.Draw(img, image.Rect(e.x, e.y, e.x+e.w, e.y+e.h), src, image.Point{}, draw.Src)
			continue
		}
		k := key{e.size, e.bold}
		if faces[k] == nil {
			load := regular
			if e.bold {
				load = bold
			}
			f, err := load()
			if err != nil {
				return nil, err
			}
			faces[k], err = opentype.NewFace(f, &opentype.FaceOptions{Size: float64(e.size), DPI: 72, Hinting: font.HintingFull})
			if err != nil {
				return nil, err
			}
		}
		pen := font.Drawer{Dst: img, Src: src, Face: faces[k], Dot: fixed.P(e.x, e.y)}
		pen.DrawString(e.text)
	}
	return img, nil
}

func Render(d Dashboard, o CardOptions) ([]byte, error) {
	if o.Theme != "light" && o.Theme != "dark" && o.Theme != "current" {
		return nil, errors.New("choose light, dark or current")
	}
	s := card(d, o)
	switch o.Format {
	case "svg":
		return s.svg(), nil
	case "pdf":
		return s.pdf(), nil
	case "png":
		img, err := s.raster()
		if err != nil {
			return nil, err
		}
		var b bytes.Buffer
		err = png.Encode(&b, img)
		return b.Bytes(), err
	default:
		return nil, errors.New("choose svg, png or pdf")
	}
}

// Save renders in memory first, then creates a private file exclusively.
// O_EXCL also prevents replacing an existing symlink or file picked in a dialog.
func Save(path string, d Dashboard, o CardOptions) error {
	if path == "" || !strings.EqualFold(filepath.Ext(path), "."+o.Format) {
		return errors.New("choose an output filename matching the requested format")
	}
	body, err := Render(d, o)
	if err != nil {
		return err
	}
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	_, err = f.Write(body)
	if err = errors.Join(err, f.Close()); err != nil {
		_ = os.Remove(path)
	}
	return err
}
