package runner

import (
	"math"
	"strconv"
	"strings"
)

// Mode is how actual output is matched against expected output.
type Mode string

const (
	Tokens Mode = "tokens" // whitespace-insensitive token equality, like Codeforces' wcmp
	Exact  Mode = "exact"  // equal after trimming trailing whitespace per line and trailing blank lines
	Float  Mode = "float"  // tokens; numeric tokens within abs/rel eps
	None   Mode = "none"   // show output only, never judge
)

// Mismatch locates the first difference. Line/Col are 1-based positions in the actual output.
type Mismatch struct {
	Line, Col int
	Want, Got string // empty Want = extra output; empty Got = missing output
}

// A cursor borrows its input and returns one token at a time. Its line and
// column identify the next byte, including trailing whitespace at EOF.
type tokenCursor struct {
	s              string
	pos, line, col int
}

func space(c byte) bool { return c == ' ' || c == '\t' || c == '\n' || c == '\r' }

func (c *tokenCursor) next() (string, int, int) {
	for c.pos < len(c.s) && space(c.s[c.pos]) {
		if c.s[c.pos] == '\n' {
			c.line++
			c.col = 1
		} else {
			c.col++
		}
		c.pos++
	}
	start, col := c.pos, c.col
	for c.pos < len(c.s) && !space(c.s[c.pos]) {
		c.pos++
	}
	c.col += c.pos - start
	return c.s[start:c.pos], c.line, col
}

// Compare reports whether actual matches expected under mode. eps is used by Float.
func Compare(mode Mode, expected, actual string, eps float64) (bool, *Mismatch) {
	switch mode {
	case None:
		return true, nil
	case Exact:
		return compareExact(expected, actual)
	}
	want, got := tokenCursor{s: expected, line: 1, col: 1}, tokenCursor{s: actual, line: 1, col: 1}
	for {
		a, _, _ := want.next()
		b, line, col := got.next()
		if a == b {
			if a == "" {
				return true, nil
			}
			continue
		}
		if mode == Float && a != "" && b != "" && floatEq(a, b, eps) {
			continue
		}
		return false, &Mismatch{Line: line, Col: col, Want: a, Got: b}
	}
}

func floatEq(a, b string, eps float64) bool {
	x, e1 := strconv.ParseFloat(a, 64)
	y, e2 := strconv.ParseFloat(b, 64)
	if e1 != nil || e2 != nil || math.IsNaN(x) || math.IsNaN(y) {
		return false
	}
	// absolute or relative error, like the Codeforces statements say
	return math.Abs(x-y) <= eps*math.Max(1, math.Abs(x))
}

func trimLines(s string) []string {
	ls := strings.Split(strings.ReplaceAll(s, "\r\n", "\n"), "\n")
	for i := range ls {
		ls[i] = strings.TrimRight(ls[i], " \t\r")
	}
	for len(ls) > 0 && ls[len(ls)-1] == "" {
		ls = ls[:len(ls)-1]
	}
	return ls
}

func compareExact(expected, actual string) (bool, *Mismatch) {
	want, got := trimLines(expected), trimLines(actual)
	for i := 0; i < max(len(want), len(got)); i++ {
		switch {
		case i >= len(got):
			return false, &Mismatch{Line: i + 1, Col: 1, Want: want[i]}
		case i >= len(want):
			return false, &Mismatch{Line: i + 1, Col: 1, Got: got[i]}
		case want[i] != got[i]:
			col := 1
			for col <= len(want[i]) && col <= len(got[i]) && want[i][col-1] == got[i][col-1] {
				col++
			}
			return false, &Mismatch{Line: i + 1, Col: col, Want: want[i], Got: got[i]}
		}
	}
	return true, nil
}
