package scrape

import "strings"

// mathRows handles a single, rectangular TeX environment in a formula.
// Anything requiring alignment rules, nested environments or custom spacing
// falls back as one unit. Never present a half-converted system of equations.
func mathRows(latex string) []string {
	prefix, rest, found := strings.Cut(strings.TrimSpace(latex), `\begin{`)
	if !found || len(latex) > maxFormulaBytes {
		return nil
	}
	name, rest, found := strings.Cut(rest, "}")
	if !found || !supportedMath(prefix) {
		return nil
	}
	body, found := strings.CutSuffix(rest, `\end{`+name+"}")
	if !found || strings.Contains(body, `\&`) {
		return nil
	}
	left, right := "", ""
	switch name {
	case "cases":
		left = "{ "
	case "bmatrix":
		left, right = "[ ", " ]"
	case "pmatrix":
		left, right = "( ", " )"
	case "vmatrix":
		left, right = "| ", " |"
	case "matrix", "smallmatrix", "aligned", "gathered":
	default:
		return nil
	}
	var lines []string
	if prefix = strings.TrimSpace(prefix); prefix != "" {
		lines = append(lines, unicodeMath(prefix))
	}
	columns := 0
	// One trailing row separator is conventional. An empty interior row
	// might be significant, so do not silently drop it.
	body = strings.TrimSuffix(strings.TrimSpace(body), `\\`)
	for row := range strings.SplitSeq(body, `\\`) {
		if strings.HasPrefix(strings.TrimSpace(row), "[") {
			return nil
		}
		cells := strings.Split(row, "&")
		if columns == 0 {
			columns = len(cells)
		}
		if columns != len(cells) || (name == "cases" && columns != 2) {
			return nil
		}
		for i, cell := range cells {
			cell = strings.TrimSpace(cell)
			if cell == "" || !supportedMath(cell) {
				return nil
			}
			cells[i] = unicodeMath(cell)
		}
		lines = append(lines, left+strings.Join(cells, " │ ")+right)
	}
	return lines
}
