package img

import (
	"image"
	"image/color"
	"math"
)

// DiagramSize fits the diagram independently of the reader's text wrapping.
// A block cell carries a 2x2 colour approximation, not eight source pixels
// across like a native graphics cell. Do not shrink both by the same factor.
func DiagramSize(mode Mode, w, h, cols, rows int) (int, int) {
	// Both dimensions must fit the Kitty placeholder diacritic table. Limit
	// oversized text-mode buffers too (they contain truecolour escapes).
	cols, rows = min(cols, 256), min(rows, 128)
	if mode == Blocks {
		return fit(w, h, cols, rows, 2)
	}
	return Fit(w, h, cols, rows)
}

// The terminal scales the uploaded PNG to each placement. Retain thin lines
// on HiDPI displays while bounding both a tall image and a wide panorama.
func uploadSize(w, h int) (int, int) {
	const maxSide, maxArea = 2560, 3 << 20
	f := min(1.0, float64(maxSide)/float64(max(w, h)), math.Sqrt(maxArea/(float64(w)*float64(h))))
	return max(1, int(float64(w)*f)), max(1, int(float64(h)*f))
}

// resample weights the fractional pixels on the perimeter of each output
// sample. With non-integer reductions, assigning a whole source column to
// one bucket can make a one-pixel line change thickness as the pane resizes.
// The weights use integer units: output samples span sw by sh, input pixels
// span w by h. A decoded source has at most maxPixels pixels.
func resample(src image.Image, w, h int) *image.RGBA {
	b := src.Bounds()
	sw, sh := b.Dx(), b.Dy()
	if sw%w == 0 && sh%h == 0 {
		return Scale(src, w, h)
	}
	out := image.NewRGBA(image.Rect(0, 0, w, h))
	fast, _ := src.(image.RGBA64Image)
	area := uint64(sw) * uint64(sh)
	for y := range h {
		top, bottom := y*sh, (y+1)*sh
		for x := range w {
			left, right := x*sw, (x+1)*sw
			var r, g, blue uint64
			for yy := top / h; yy*h < bottom; yy++ {
				dy := min(bottom, (yy+1)*h) - max(top, yy*h)
				for xx := left / w; xx*w < right; xx++ {
					dx := min(right, (xx+1)*w) - max(left, xx*w)
					weight := uint64(dx * dy)
					var cr, cg, cb, a uint32
					if fast != nil {
						cr, cg, cb, a = fast.RGBA64At(b.Min.X+xx, b.Min.Y+yy).RGBA()
					} else {
						cr, cg, cb, a = src.At(b.Min.X+xx, b.Min.Y+yy).RGBA()
					}
					r += uint64(cr+0xffff-a) * weight
					g += uint64(cg+0xffff-a) * weight
					blue += uint64(cb+0xffff-a) * weight
				}
			}
			out.SetRGBA(x, y, color.RGBA{uint8(r / area >> 8), uint8(g / area >> 8), uint8(blue / area >> 8), 255})
		}
	}
	return out
}

// A cell has two colours. Pick the least-squared-error partition of the
// four quadrants. A mask and its inverse differ only in which colour is
// foreground, so the upper-left quadrant can always be foreground. Try
// the upper half first for uniform fills and terminals with older fonts.
func cell(p [4]color.RGBA) (rune, color.RGBA, color.RGBA) {
	if p[0] == p[1] && p[2] == p[3] {
		return '▀', p[0], p[2]
	}
	var foreground, background color.RGBA
	var glyph rune
	best := math.MaxInt
	for _, opt := range [...]struct {
		mask  int
		glyph rune
	}{
		{3, '▀'}, {5, '▌'}, {9, '▚'}, {1, '▘'}, {7, '▛'}, {11, '▜'}, {13, '▙'},
	} {
		var a [2][4]int
		for i, c := range p {
			g := &a[opt.mask>>i&1]
			g[0] += int(c.R)
			g[1] += int(c.G)
			g[2] += int(c.B)
			g[3]++
		}
		// Sum of squared sample values is constant. Minimizing error is
		// equivalent to maximizing the sum of squared group sums / count.
		score := 0
		for _, g := range a {
			score -= (g[0]*g[0] + g[1]*g[1] + g[2]*g[2]) * 6 / g[3]
		}
		if score < best {
			best, glyph = score, opt.glyph
			foreground, background = average(a[1]), average(a[0])
		}
	}
	return glyph, foreground, background
}

func average(g [4]int) color.RGBA {
	return color.RGBA{uint8((g[0] + g[3]/2) / g[3]), uint8((g[1] + g[3]/2) / g[3]), uint8((g[2] + g[3]/2) / g[3]), 255}
}
