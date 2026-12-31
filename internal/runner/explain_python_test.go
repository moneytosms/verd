package runner

import (
	"fmt"
	"os"
	"path/filepath"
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
		{at + "TypeError: 'int' object is not iterable", "range(n)"},
		{at + "TypeError: int() argument must be a string, a bytes-like object or a real number, not 'list'", "map(int, input().split())"},
		{at + "ValueError: invalid literal for int() with base 10: '3 17 4'", "several values"},
		{at + "ValueError: invalid literal for int() with base 10: '1.5'", "float()"},
		{at + "ValueError: not enough values to unpack (expected 3, got 1)", "3 names on the left but only 1"},
		{at + "ValueError: too many values to unpack (expected 2)", "only 2 names"},
		{at + "SyntaxError: invalid decimal literal", "letter stuck to it"},
		{at + "NameError: name 'totl' is not defined", "Nothing called totl"},
		{at + "TypeError: unhashable type: 'list'", "wrong type"},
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

// The line to change is often not the line that failed.
func TestUnconvertedInput(t *testing.T) {
	path := filepath.Join(t.TempDir(), "main.py")
	for src, want := range map[string]string{
		"k, n, w = input().split()\nfor i in range(1, w + 1):\n": "Line 1 reads text, not numbers. If they are numbers, write: k, n, w = map(int, input().split())",
		"a = input().split()\nprint(a[0] + 1)\n":                 "list(map(int, input().split()))",
		"p, q = input().split()\nprint(q - p)\n":                 "Line 1 reads text, not numbers. If they are numbers, write: p, q = map(int, input().split())",
		"w = input()\nprint(w[0] + len(w) - 2 + w[-1])\n":        "str(len(w) - 2)",
		"c = 0\nc = c + print(c)\n":                              "Put it on a line of its own",
		"m, n = input()\n":                                       "m, n = map(int, input().split())",
		"n = input()\nprint(n > 3)\n":                            "n = int(input())",
		"n = input()\nm = input()\nprint(n > 3)\n":               "One value here is text",
	} {
		if err := os.WriteFile(path, []byte(src), 0o644); err != nil {
			t.Fatal(err)
		}
		line := strings.Count(src, "\n")
		e := Explain(Result{Verdict: RE, ExitCode: 1, Stderr: fmt.Sprintf("Traceback (most recent call last):\n  File %q, line %d, in <module>\nTypeError: can only concatenate str (not \"int\") to str\n", path, line)})
		if strings.Contains(src, "m = input") {
			e = Explain(Result{Verdict: RE, ExitCode: 1, Stderr: fmt.Sprintf("  File %q, line %d, in <module>\nTypeError: '>' not supported between instances of 'str' and 'int'\n", path, line)})
		}
		if src == "m, n = input()\n" {
			e = Explain(Result{Verdict: RE, ExitCode: 1, Stderr: fmt.Sprintf("  File %q, line 1, in <module>\nValueError: too many values to unpack (expected 2)\n", path)})
		}
		if strings.Contains(src, "+ print") {
			e = Explain(Result{Verdict: RE, ExitCode: 1, Stderr: fmt.Sprintf("  File %q, line 2, in <module>\nTypeError: unsupported operand type(s) for +: 'int' and 'NoneType'\n", path)})
		}
		if strings.Contains(src, "p, q") {
			e = Explain(Result{Verdict: RE, ExitCode: 1, Stderr: fmt.Sprintf("  File %q, line %d, in <module>\nTypeError: unsupported operand type(s) for -: 'str' and 'str'\n", path, line)})
		}
		if !strings.Contains(e.Hint, want) {
			t.Errorf("%q explained as %q", src, e.Hint)
		}
	}
}

func TestTextNumbers(t *testing.T) {
	f := newFixture(t)
	for src, want := range map[string]bool{
		"n = input()\nscores = input().split()\nprint(max(scores))\n":                     true,
		"scores = input().split()\nprint(max(int(x) for x in scores))\n":                  false,
		"scores = list(map(int, input().split()))\n":                                      false,
		"scores = input().split()\nscores = list(map(int, scores))\nprint(max(scores))\n": false,
	} {
		if got := textNumbers(f.write("t.py", src), "2\n9 10\n"); (got != "") != want {
			t.Errorf("%q: %q", src, got)
		}
	}
	if got := textNumbers(f.write("t.py", "s = input().split()\n"), "a b\n"); got != "" {
		t.Error("words: ", got)
	}
}
