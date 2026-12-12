package img

import (
	"image"
	"image/color"
	"image/draw"
	"testing"
)

// Same decoded, opaque input and 80x30 pane for both rendering paths.
// No terminal or transport is involved: measure only string construction.
func BenchmarkDiagramProtocol(b *testing.B) {
	src := image.NewRGBA(image.Rect(0, 0, 1024, 768))
	draw.Draw(src, src.Bounds(), image.White, image.Point{}, draw.Src)
	for i := range 768 {
		src.Set(i, i, color.Black)
	}
	const id = 12345
	region := image.Rect(256, 192, 768, 576)
	for _, tc := range []struct {
		name   string
		render func() (string, []string)
	}{
		{"blocks", func() (string, []string) { return "", BlockLines(src, 80, 30) }},
		{"kitty-first", func() (string, []string) { return Transmit(id, src) + Place(id, 80, 30), Placeholders(id, 80, 30) }},
		{"kitty-zoom", func() (string, []string) {
			return PlaceRegion(id, src.Bounds(), region, 80, 30), Placeholders(id, 80, 30)
		}},
	} {
		b.Run(tc.name, func(b *testing.B) {
			var cmd string
			var lines []string
			for b.Loop() {
				cmd, lines = tc.render()
			}
			size := len(cmd)
			for _, row := range lines {
				size += len(row)
			}
			b.ReportMetric(float64(size), "bytes-built/op")
		})
	}
}
