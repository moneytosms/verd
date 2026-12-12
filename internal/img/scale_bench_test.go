package img

import (
	"bytes"
	"image"
	"image/color"
	"testing"
)

func BenchmarkScaleDiagram(b *testing.B) {
	src := image.NewRGBA(image.Rect(0, 0, 1024, 768))
	for i := range src.Pix {
		src.Pix[i] = byte(i)
	}
	for b.Loop() {
		Scale(src, 80, 60)
	}
}

// opaqueImage hides RGBA64At so Scale has to take its generic fallback.
type opaqueImage struct{ image.Image }

func TestScaleFastPathMatchesGeneric(t *testing.T) {
	bounds := image.Rect(2, -3, 19, 10)
	for _, src := range []interface {
		image.Image
		Set(int, int, color.Color)
	}{image.NewRGBA(bounds), image.NewNRGBA(bounds), image.NewRGBA64(bounds)} {
		for y := bounds.Min.Y; y < bounds.Max.Y; y++ {
			for x := bounds.Min.X; x < bounds.Max.X; x++ {
				src.Set(x, y, color.NRGBA{uint8(x * 19), uint8(x * y), uint8(y * 91), uint8(13*x + 11*y)})
			}
		}
		for _, size := range [][2]int{{8, 3}, {27, 21}, {1, 1}} {
			got := Scale(src, size[0], size[1])
			want := Scale(opaqueImage{src}, size[0], size[1])
			if !bytes.Equal(got.Pix, want.Pix) {
				t.Fatalf("different results for %T at %v", src, size)
			}
		}
	}
}
