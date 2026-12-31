package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/scrape"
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
