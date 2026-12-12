package tui

import (
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/workspace"
)

// Run a real solution via key presses. F and R must not combine an old AC
// with a newly passing case after a source edit.
func TestPartialRunAfterEdit(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 missing")
	}
	dir := t.TempDir()
	write := func(name, contents string) string {
		p := filepath.Join(dir, name)
		if err := os.WriteFile(p, []byte(contents), 0o644); err != nil {
			t.Fatal(err)
		}
		return p
	}
	m, ch := openWithTests(t, nil)
	close(ch)
	spec := runner.Spec{Solution: write("main.py", "print(1)"), Lang: config.Default().Lang["python"], Mode: runner.Tokens,
		Tests: []workspace.Test{
			{Name: "sample-1", In: write("1.in", ""), Ans: write("1.ans", "1\n")},
			{Name: "sample-2", In: write("2.in", ""), Ans: write("2.ans", "2\n")},
		}}
	m.detail.Samples = []scrape.Sample{{Output: "1\n"}, {Output: "2\n"}}
	m.deps.Tests = func(ctx context.Context, _ cf.Problem, _ *scrape.Detail, opt RunOpts) (<-chan runner.Event, error) {
		s := spec
		s.Only, s.Live = opt.Only, true
		return runner.Run(ctx, s), nil
	}
	runKey := func(key string) {
		next, cmd := send(m, key)
		m = next
		if cmd == nil {
			t.Fatalf("no test run for %s", key)
		}
		for cmd != nil {
			m, cmd = step(t, m, cmd)
		}
	}
	runKey("t")
	if m.run.overall != runner.WA {
		t.Fatalf("initially expected WA: %+v", m.run)
	}
	write("main.py", "print(2)")
	runKey("F")
	if m.run.overall != "partial" || len(m.run.results) != 1 || !strings.Contains(plain(m), "1/2 AC") || strings.Contains(plain(m), "2/2 AC") {
		t.Fatalf("old result incorrectly retained: %+v\n%s", m.run, plain(m))
	}
	runKey("R")
	if m.run.overall != runner.WA || len(m.run.results) != 2 {
		t.Fatalf("same build should merge results of the two subsets: %+v", m.run)
	}
	write("main.py", "print(1)")
	runKey("R")
	if m.run.overall != "partial" || len(m.run.results) != 1 {
		t.Fatalf("edited source must discard previous results: %+v", m.run)
	}
}
