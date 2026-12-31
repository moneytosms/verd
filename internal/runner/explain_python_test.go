package runner

import (
	"strings"
	"testing"
)

// A Python mistake is explained as Python, never as a C main.
func TestExplainPython(t *testing.T) {
	const at = "  File \"/w/main.py\", line 3\n    print(1\n         ^\n"
	for _, c := range []struct{ stderr, want string }{
		{at + "SyntaxError: '(' was never closed", "could not read this line"},
		{at + "IndentationError: unexpected indent", "spaces at the start"},
		{"Traceback (most recent call last):\n" + at + "decimal.InvalidOperation: x", "Python stopped"},
	} {
		e := Explain(Result{Verdict: RE, ExitCode: 1, Stderr: c.stderr})
		if !strings.Contains(e.Hint, c.want) || strings.Contains(e.Hint, "main must") {
			t.Errorf("%q explained as %q", c.stderr, e.Hint)
		}
	}
}
