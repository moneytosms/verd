package img

import (
	"bytes"
	"encoding/base64"
	"image"
	"image/color"
	"image/draw"
	"image/png"
	"strings"
	"testing"

	"github.com/charmbracelet/x/ansi"
)

func TestDiagramSizes(t *testing.T) {
	for _, tc := range []struct {
		mode                   Mode
		w, h, cols, rows, c, r int
	}{
		{Blocks, 320, 160, 80, 30, 80, 20},
		{Kitty, 320, 160, 80, 30, 40, 10},
		{Kitty, 1600, 1200, 160, 48, 128, 48},
		{Blocks, 280, 700, 80, 45, 36, 45},
		{Blocks, 40, 40, 1, 1, 1, 1},
		{Kitty, 4096, 4096, 800, 800, 256, 128},
	} {
		if c, r := DiagramSize(tc.mode, tc.w, tc.h, tc.cols, tc.rows); c != tc.c || r != tc.r {
			t.Fatalf("%+v: got %dx%d", tc, c, r)
		}
	}
	for _, sz := range []image.Point{{2560, 1024}, {1200, 2200}, {4096, 4096}, {1, 1 << 23}, {1 << 23, 1}} {
		w, h := uploadSize(sz.X, sz.Y)
		if w < 1 || h < 1 || w > 2560 || h > 2560 || w*h > 3<<20 {
			t.Fatalf("%v -> %dx%d exceeds upload cap", sz, w, h)
		}
	}
}

func TestKittyPNGKeepsFineDetail(t *testing.T) {
	src := image.NewNRGBA(image.Rect(11, 17, 1931, 1097))
	draw.Draw(src, src.Bounds(), image.White, image.Point{}, draw.Src)
	draw.Draw(src, image.Rect(1471, 17, 1472, 1097), image.Black, image.Point{}, draw.Src)
	src.SetNRGBA(12, 17, color.NRGBA{R: 255, A: 0})
	var payload strings.Builder
	for chunk := range strings.SplitSeq(Transmit(42, src), "\x1b\\") {
		if chunk == "" {
			continue
		}
		header, data, ok := strings.Cut(chunk, ";")
		if !ok || len(data) > 4096 || !strings.Contains(header, "q=2") {
			t.Fatalf("invalid Kitty chunk %q", header)
		}
		payload.WriteString(data)
	}
	raw, err := base64.StdEncoding.DecodeString(payload.String())
	if err != nil {
		t.Fatal(err)
	}
	got, err := png.Decode(bytes.NewReader(raw))
	if err != nil {
		t.Fatal(err)
	}
	if got.Bounds() != image.Rect(0, 0, 1920, 1080) {
		t.Fatalf("lost source resolution: %v", got.Bounds())
	}
	for x, want := range map[int]uint32{1: 65535, 1459: 65535, 1460: 0, 1461: 65535} {
		r, g, b, a := got.At(x, 0).RGBA()
		if r != want || g != want || b != want || a != 65535 {
			t.Errorf("column %d: %v", x, got.At(x, 0))
		}
	}
}

func TestQuadrantsKeepBinaryPatterns(t *testing.T) {
	for mask := range 16 {
		src := image.NewRGBA(image.Rect(0, 0, 2, 2))
		for i := range 4 {
			c := color.White
			if mask&(1<<i) != 0 {
				c = color.Black
			}
			src.Set(i%2, i/2, c)
		}
		line := BlockLines(src, 1, 1)[0]
		glyph := ansi.Strip(line)
		if ansi.StringWidth(line) != 1 {
			t.Fatal("one cell must use one column")
		}
		decoded, ok := map[string]int{"▀": 3, "▌": 5, "▚": 9, "▘": 1, "▛": 7, "▜": 11, "▙": 13}[glyph]
		if !ok {
			t.Fatalf("unknown quadrant %q", glyph)
		}
		if strings.Contains(line, "38;2;255;255;255;") {
			decoded ^= 15
		}
		if mask == 0 || mask == 15 {
			if strings.Contains(line, "38;2;255;255;255;48;2;255;255;255") {
				decoded = 0
			} else if strings.Contains(line, "38;2;0;0;0;48;2;0;0;0") {
				decoded = 15
			}
		}
		if decoded != mask {
			t.Errorf("mask %04b became %04b: %q", mask, decoded, line)
		}
	}
}

func TestAreaResizeSharesThinEdge(t *testing.T) {
	src := image.NewNRGBA(image.Rect(-1, -2, 2, -1))
	src.SetNRGBA(0, -2, color.NRGBA{A: 255})
	for _, in := range []image.Image{src, opaqueImage{src}} {
		got := resample(in, 2, 1)
		if a, b := got.RGBAAt(0, 0), got.RGBAAt(1, 0); a != b || a.R != 170 || a.A != 255 {
			t.Fatalf("fractional coverage asymmetric: %v %v", a, b)
		}
	}
}

func BenchmarkDiagramBlocks(b *testing.B) {
	src := image.NewRGBA(image.Rect(0, 0, 1024, 768))
	draw.Draw(src, src.Bounds(), image.White, image.Point{}, draw.Src)
	for i := range 768 {
		src.Set(i, i, color.Black)
	}
	b.ReportAllocs()
	for b.Loop() {
		BlockLines(src, 80, 30)
	}
}
