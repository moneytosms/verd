package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/workspace"
)

// The desktop's stress test: helpers are created once, the slow answer must be written,
// and a planted bug is found with the input that shows it.
func TestAPIStress(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("needs python3")
	}
	isolatedAPI(t)
	var ref apiSolution
	expectAPI(t, 0, "", &ref, "edit", "0First", "--lang", "python")
	sol := ref.Path
	var files apiHelpers
	expectAPI(t, 0, "", &files, "stress", "files", sol)
	if len(files.Files) != 2 || !files.Files[0].Untouched || files.Files[0].Kind != "brute" {
		t.Fatal(files)
	}
	expectAPI(t, 2, "helper", nil, "stress", "run", sol)
	write := func(path, text string) {
		t.Helper()
		if err := os.WriteFile(path, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	dir := filepath.Dir(sol)
	write(filepath.Join(dir, "gen.py"), "import random, sys\nrandom.seed(int(sys.argv[1]))\nprint(random.randint(1, 9))\n")
	write(filepath.Join(dir, "brute.py"), "print(int(input()))\n")
	write(sol, "n = int(input())\nprint(n if n != 5 else 0)\n")
	var r apiStressResult
	expectAPI(t, 0, "", &r, "stress", "run", sol)
	if r.Kind != "mismatch" || strings.TrimSpace(r.Input) != "5" || strings.TrimSpace(r.Expected) != "5" || strings.TrimSpace(r.Actual) != "0" {
		t.Fatal(r)
	}
	var src sourceResult
	expectAPI(t, 0, "", &src, "read", "0First", "--lang", "python", "--helper", "brute", "--expect-path", files.Files[0].Path)
	if src.Path != files.Files[0].Path || !strings.Contains(src.Source, "int(input())") {
		t.Fatal(src)
	}
	expectAPI(t, 2, "invalid_arguments", nil, "read", "0First", "--lang", "python", "--helper", "main")
	// A helper that leads elsewhere is never run.
	os.Remove(filepath.Join(dir, "brute.py"))
	if err := os.Symlink("/etc/hostname", filepath.Join(dir, "brute.py")); err != nil {
		t.Fatal(err)
	}
	expectAPI(t, 2, "workspace", nil, "stress", "run", sol)
}

// A problem known to have one test per input starts without a loop over a count.
func TestSingleTestTemplate(t *testing.T) {
	isolatedAPI(t)
	s, err := openStore()
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	for id, c := range map[int]struct {
		text string
		loop bool
	}{1900: {"The first line contains n.", false}, 1901: {"The first line contains the number of test cases t.", true}} {
		if err := s.SaveDetail(id, "A", &scrape.Detail{Statement: c.text}, time.Now()); err != nil {
			t.Fatal(err)
		}
		var sol apiSolution
		expectAPI(t, 0, "", &sol, "edit", strconv.Itoa(id)+"A", "--lang", "cpp")
		b, err := os.ReadFile(sol.Path)
		if err != nil {
			t.Fatal(err)
		}
		if got := strings.Contains(string(b), "while (T--)"); got != c.loop || !strings.Contains(string(b), "    return 0;\n}") {
			t.Errorf("%d: loop %v\n%s", id, got, b[len(b)-200:])
		}
	}
}

func TestNegativeGenerator(t *testing.T) {
	for text, want := range map[string]bool{
		"(<span>1 ≤ <i>n</i> ≤ 10<sup>5</sup></span>)":                 false,
		"integers ($$$-10^9 \\le a_i \\le 10^9$$$)":                    true,
		"integers ($$$-2 \\cdot 10^5 \\le a_i$$$)":                     true,
		"<span>( - 10<sup>9</sup> ≤ <i>a</i> ≤ 10<sup>9</sup>)</span>": true,
		"index ($$$1 \\le i \\le n - 1$$$) with n - 1 ≤ m":             false,
	} {
		if got := negativeLimit(text); got != want {
			t.Errorf("%q: %v", text, got)
		}
	}
	for text, want := range map[string]bool{
		`$$$1 \le a_i \le 10^9$$$`: true, `$$$-10^9 \le a_i \le 10^9$$$`: true, "1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup>": true,
		`$$$1 \le a_i \le 100$$$`: false, `$$$1 \le n \le 10^9$$$`: false,
	} {
		if got := largeLimit(text); got != want {
			t.Errorf("large %q: %v", text, got)
		}
	}
	for _, lang := range []string{"cpp", "c", "python"} {
		cfg := config.Default()
		starter, _ := workspace.LoadKindTemplate(t.TempDir(), "gen.", lang, cfg.Lang[lang])
		if changed := withNegatives(starter); starter == "" || changed == starter || !strings.Contains(changed, "size") {
			t.Errorf("%s generator is unchanged", lang)
		}
		for _, tmpl := range []string{starter, withNegatives(starter)} {
			if n := strings.Count(withLarge(tmpl), "most"); n < 2 {
				t.Errorf("%s generator has no large values: %d", lang, n)
			}
		}
	}
}

func TestSeveralTests(t *testing.T) {
	for text, want := range map[string]bool{
		"The first line of each test case contains an integer q, the number of operations.": false,
		"The first line contains t, the number of <b>test</b> cases.":                       true,
		"Then t test cases follow. Each test case is characterized by one integer n.":       true,
		"Each test contains multiple test cases.":                                           true,
		"All possible permutations in the first test case: (2, 3).":                         false,
	} {
		if got := severalTests(text); got != want {
			t.Errorf("%q: %v", text, got)
		}
	}
}

func TestShapedGenerator(t *testing.T) {
	const several = "The first line contains t, the number of test cases."
	for _, tc := range []struct{ name, statement, input, want string }{
		{"three numbers", "", "3 4 5\n", `^-?\d+ -?\d+ -?\d+ ?\n$`},
		{"tests of two numbers", several, "2\n3 7\n4 12\n", `^1\n-?\d+ -?\d+ ?\n$`},
		{"numbers from their own limits", several + ` $$$1 \le t \le 1000$$$. Each has $$$n$$$ ($$$70 \le n \le 10^9$$$) and $$$k$$$ ($$$90 \le k \le 10^9$$$).`, "2\n73 97\n74 92\n", `^1\n\d{2,} \d{2,} ?\n$`},
		{"tests with a list", several, "1\n3\n1 2 3\n", `^1\n\d+\n[-\d ]+\n$`},
		{"a list", "", "3\n1 2 3\n", `^\d+\n[-\d ]+\n$`},
	} {
		for _, lang := range []string{"cpp", "c", "python"} {
			cfg := config.Default()
			starter, _ := workspace.LoadKindTemplate(t.TempDir(), "gen.", lang, cfg.Lang[lang])
			dir := t.TempDir()
			for _, tmpl := range []string{starter, withLarge(withNegatives(starter))} {
				src, exe := filepath.Join(dir, "gen."+cfg.Lang[lang].Ext), filepath.Join(dir, "gen")
				text := shaped(tmpl, &scrape.Detail{Statement: tc.statement, Samples: []scrape.Sample{{Input: tc.input}}})
				if err := os.WriteFile(src, []byte(text), 0o600); err != nil {
					t.Fatal(err)
				}
				run := exec.Command("python3", src, "5")
				if lang != "python" {
					cc := map[string]string{"cpp": "g++", "c": "gcc"}[lang]
					if _, err := exec.LookPath(cc); err != nil {
						continue
					}
					if out, err := exec.Command(cc, "-o", exe, src).CombinedOutput(); err != nil {
						t.Fatalf("%s %s: %s\n%s", tc.name, lang, out, text)
					}
					run = exec.Command(exe, "5")
				} else if _, err := exec.LookPath("python3"); err != nil {
					continue
				}
				out, err := run.Output()
				if err != nil || !regexp.MustCompile(tc.want).Match(out) {
					t.Errorf("%s %s: %v %q\n%s", tc.name, lang, err, out, text)
				}
			}
		}
	}
}

func TestBruteReadsEachTest(t *testing.T) {
	cfg := config.Default()
	for lang, want := range map[string]string{"cpp": "while (t--)", "c": "while (t--)", "python": "for _ in range(int(input())):"} {
		starter, _ := workspace.LoadKindTemplate(t.TempDir(), "brute.", lang, cfg.Lang[lang])
		if got := eachTest(starter); !strings.Contains(got, want) {
			t.Errorf("%s:\n%s", lang, got)
		}
	}
}
