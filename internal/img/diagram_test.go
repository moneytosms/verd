package img

import (
	"bytes"
	"image"
	"image/color"
	"image/png"
	"strings"
	"testing"
)

func TestDiagramBoundary(t *testing.T) {
	for _, s := range []string{"https://cses.fi/file/abcd", "https://espresso.codeforces.com/plot.png", "https://codeforces.com/predownloaded/1/graph.jpg"} {
		if !DiagramURL(s) {
			t.Error(s)
		}
	}
	for _, s := range []string{"http://cses.fi/file/a", "https://user@cses.fi/file/a", "https://cses.fi:8443/file/a", "https://cses.fi/file/../profile", "https://cses.fi/file/%2e%2e/", "https://codeforces.com/profile", "https://cses.fi/file/a?secret=yes", "https://espresso.codeforces.com.evil/d.png", "data:image/png;base64,x", "https://127.0.0.1/file/a"} {
		if DiagramURL(s) {
			t.Error(s)
		}
	}
	if _, err := cleanDiagram(strings.NewReader("<svg/>")); err == nil {
		t.Fatal("accepted XML")
	}
	var raw bytes.Buffer
	pic := image.NewNRGBA(image.Rect(0, 0, 1024, 257))
	pic.SetNRGBA(800, 120, color.NRGBA{R: 43, A: 255})
	if err := png.Encode(&raw, pic); err != nil {
		t.Fatal(err)
	}
	raw.WriteString("unexpected trailing content")
	data, err := cleanDiagram(&raw)
	if err != nil || bytes.Contains(data, []byte("trailing content")) {
		t.Fatal(err)
	}
	got, err := png.Decode(bytes.NewReader(data))
	if err != nil || got.Bounds() != pic.Bounds() || !bytes.Equal([]byte{43, 0, 0, 255}, pixel(got.At(800, 120))) {
		t.Fatal("native pixel not preserved", err)
	}
}
func pixel(c color.Color) []byte {
	r, g, b, a := c.RGBA()
	return []byte{byte(r >> 8), byte(g >> 8), byte(b >> 8), byte(a >> 8)}
}
