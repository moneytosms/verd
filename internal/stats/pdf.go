package stats

import (
	"bytes"
	"fmt"
	"strings"
)

// A single-page PDF uses standard built-in fonts and hex strings. No file
// references, scripts or user-supplied URI actions are supported.
func (s scene) pdf() []byte {
	var content, links, doc bytes.Buffer
	for _, e := range s {
		fmt.Fprintf(&content, "%.4f %.4f %.4f rg\n", float64(e.fill.R)/255, float64(e.fill.G)/255, float64(e.fill.B)/255)
		if e.size == 0 {
			fmt.Fprintf(&content, "%d %d %d %d re f\n", e.x, height-e.y-e.h, e.w, e.h)
			continue
		}
		face := "R"
		if e.bold {
			face = "B"
		}
		// Standard Helvetica in WinAnsi covers ASCII handles and every label.
		text := strings.Map(func(r rune) rune {
			if r == '–' {
				return '-'
			}
			if r < 32 || r > 126 {
				return '?'
			}
			return r
		}, e.text)
		fmt.Fprintf(&content, "BT /%s %d Tf %d %d Td <%x> Tj ET\n", face, e.size, e.x, height-e.y, text)
		if e.url != "" {
			fmt.Fprintf(&links, "<< /Type /Annot /Subtype /Link /Rect [%d %d %d %d] /Border [0 0 0] /A << /S /URI /URI <%x> >> >>\n", e.x, height-e.y-5, width-48, height-e.y+e.size, e.url)
		}
	}
	objects := []string{
		"<< /Type /Catalog /Pages 2 0 R >>",
		"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
		fmt.Sprintf("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %d %d] /Resources << /Font << /R 4 0 R /B 5 0 R >> >> /Contents 6 0 R /Annots [%s] >>", width, height, links.String()),
		"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
		"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
		fmt.Sprintf("<< /Length %d >>\nstream\n%sendstream", content.Len(), content.String()),
	}
	doc.WriteString("%PDF-1.4\n")
	var offsets []int
	for i, object := range objects {
		offsets = append(offsets, doc.Len())
		fmt.Fprintf(&doc, "%d 0 obj\n%s\nendobj\n", i+1, object)
	}
	start := doc.Len()
	fmt.Fprintf(&doc, "xref\n0 %d\n0000000000 65535 f \n", len(objects)+1)
	for _, offset := range offsets {
		fmt.Fprintf(&doc, "%010d 00000 n \n", offset)
	}
	fmt.Fprintf(&doc, "trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n", len(objects)+1, start)
	return doc.Bytes()
}
