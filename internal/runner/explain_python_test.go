package runner

import (
	"strings"
	"testing"
)

// A Python mistake is explained as Python, never as a C main.
func TestExplainPython(t *testing.T) {
	const at = "  File \"/w/main.py\", line 3\n    print(1\n         ^\n"
	for _, c := range []struct{ stderr, want string }{
		{at + "SyntaxError: '(' was never closed", "no partner"},
		{at + "SyntaxError: invalid syntax", "could not read this line"},
		{at + "IndentationError: unexpected indent", "more spaces than the one above"},
		{at + "IndentationError: expected an indented block after 'if' statement on line 2", "Line 2 ends with a colon"},
		{at + "SyntaxError: expected ':'", "colon is missing"},
		{at + "TypeError: '>' not supported between instances of 'str' and 'int'", "int(input())"},
		{at + "TypeError: not all arguments converted during string formatting", "int(input())"},
		{at + "TypeError: 'int' object is not iterable", "wrong type"},
		{"Traceback (most recent call last):\n" + at + "decimal.InvalidOperation: x", "Python stopped"},
	} {
		e := Explain(Result{Verdict: RE, ExitCode: 1, Stderr: c.stderr})
		if !strings.Contains(e.Hint, c.want) || strings.Contains(e.Hint, "main must") {
			t.Errorf("%q explained as %q", c.stderr, e.Hint)
		}
	}
}

func TestUnread(t *testing.T) {
	for stderr, want := range map[string]bool{
		"  File \"a.py\", line 1\nSyntaxError: expected ':'\n":             true,
		"  File \"a.py\", line 2\nIndentationError: unexpected indent\r\n": true,
		"Traceback:\nSyntaxError: printed\nValueError: x\n":                false,
		"": false,
	} {
		if Unread(stderr) != want {
			t.Errorf("Unread(%q) = %v", stderr, !want)
		}
	}
}
