package main

import (
	"bytes"
	"context"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/ipc"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/tui"
	"github.com/moneytosms/verd/internal/workspace"
)

func TestReporterShowsStderrAndSignal(t *testing.T) {
	var b bytes.Buffer
	r := &reporter{out: &b}
	r.event(runner.Event{Kind: runner.TestFinished, Result: runner.Result{Name: "s1", Verdict: runner.RE, ExitCode: -1, Signal: "SIGABRT", Stderr: "boom\nline2\n", Input: "5 7\n"}})
	for _, w := range []string{"killed by SIGABRT", "stderr:", "    boom", "    line2", "input:", "    5 7"} {
		if !strings.Contains(b.String(), w) {
			t.Errorf("missing %q in %q", w, b.String())
		}
	}
}

func exitCode(err error) int {
	var ee *exitError
	if err == nil {
		return 0
	}
	if errors.As(err, &ee) {
		return ee.code
	}
	return -1
}

func setup(t *testing.T, src, name string, d *scrape.Detail) (cfg config.Config, path, cache string, detail detailFunc) {
	t.Helper()
	t.Setenv("XDG_DATA_HOME", t.TempDir())
	ws := t.TempDir()
	cfg = config.Default()
	cfg.Workspace = ws
	dir := filepath.Join(ws, "1", "A")
	os.MkdirAll(dir, 0o755)
	path = filepath.Join(dir, name)
	os.WriteFile(path, []byte(src), 0o644)
	detail = func(context.Context, int, string) (*scrape.Detail, error) { return d, nil }
	return cfg, path, t.TempDir(), detail
}

var sumDetail = &scrape.Detail{TimeLimitMS: 2000, MemoryLimitMB: 256, Samples: []scrape.Sample{{Input: "1 2\n", Output: "3\n"}, {Input: "5 5\n", Output: "10\n"}}}

func TestVerdTestACAndWA(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 missing")
	}
	cfg, path, cache, detail := setup(t, "a,b=map(int,input().split())\nprint(a+b)\n", "main.py", sumDetail)
	var out bytes.Buffer
	if err := testCmd(context.Background(), &out, cfg, cache, detail, nil, path, testOpts{}); err != nil {
		t.Fatalf("all AC must exit 0: %v\n%s", err, out.String())
	}
	for _, want := range []string{"1A  python", "sample-1", "sample-2", "AC", "2/2 AC"} {
		if !strings.Contains(out.String(), want) {
			t.Errorf("output missing %q:\n%s", want, out.String())
		}
	}
	// samples were materialized as files
	if b, _ := os.ReadFile(filepath.Join(filepath.Dir(path), "tests", "sample-2.ans")); string(b) != "10\n" {
		t.Errorf("sample-2.ans = %q", b)
	}
	// wrong answer: non-zero exit, mismatch reported
	os.WriteFile(path, []byte("a,b=map(int,input().split())\nprint(a+b+(1 if a==5 else 0))\n"), 0o644)
	out.Reset()
	err := testCmd(context.Background(), &out, cfg, cache, detail, nil, path, testOpts{})
	if exitCode(err) != 1 || !strings.Contains(out.String(), `line 1 col 1: want "10" got "11"`) || !strings.Contains(out.String(), "1/2 AC") {
		t.Fatalf("WA: code %d\n%s", exitCode(err), out.String())
	}
}

func TestVerdTestCompileErrorAndCache(t *testing.T) {
	if _, err := exec.LookPath("g++"); err != nil {
		t.Skip("g++ missing")
	}
	cfg, path, cache, detail := setup(t, "int main(){ return nope; }", "main.cpp", sumDetail)
	var out bytes.Buffer
	err := testCmd(context.Background(), &out, cfg, cache, detail, nil, path, testOpts{})
	if exitCode(err) != 1 || !strings.Contains(out.String(), "compile: FAILED") || !strings.Contains(out.String(), "nope") {
		t.Fatalf("CE: code %d\n%s", exitCode(err), out.String())
	}
	os.WriteFile(path, []byte("#include <iostream>\nint main(){long long a,b;std::cin>>a>>b;std::cout<<a+b<<\"\\n\";}"), 0o644)
	out.Reset()
	if err := testCmd(context.Background(), &out, cfg, cache, detail, nil, path, testOpts{}); err != nil || !strings.Contains(out.String(), "compile: ok\n") {
		t.Fatalf("%v\n%s", err, out.String())
	}
	out.Reset()
	testCmd(context.Background(), &out, cfg, cache, detail, nil, path, testOpts{})
	if !strings.Contains(out.String(), "compile: ok (cached)") {
		t.Fatalf("second run should be cached:\n%s", out.String())
	}
}

func TestVerdTestRefusals(t *testing.T) {
	cfg, path, cache, _ := setup(t, "", "main.py", nil)
	inter := func(context.Context, int, string) (*scrape.Detail, error) {
		return &scrape.Detail{Interactive: true}, nil
	}
	var out bytes.Buffer
	if err := testCmd(context.Background(), &out, cfg, cache, inter, nil, path, testOpts{}); exitCode(err) != 2 || !strings.Contains(err.Error(), "interactive") {
		t.Fatalf("interactive: %v", err)
	}
	if err := testCmd(context.Background(), &out, cfg, cache, inter, nil, "/etc/hostname", testOpts{}); exitCode(err) != 2 {
		t.Fatalf("outside workspace: %v", err)
	}
	empty := func(context.Context, int, string) (*scrape.Detail, error) { return &scrape.Detail{}, nil }
	if err := testCmd(context.Background(), &out, cfg, cache, empty, nil, path, testOpts{}); exitCode(err) != 2 || !strings.Contains(err.Error(), "no tests") {
		t.Fatalf("no tests: %v", err)
	}
}

func TestVerdTestHonorsSavedModeAndHint(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 missing")
	}
	d := &scrape.Detail{TimeLimitMS: 2000, MemoryLimitMB: 256, Hint: "float", Samples: []scrape.Sample{{Input: "\n", Output: "0.3333333333\n"}}}
	cfg, path, cache, _ := setup(t, "print('0.333333')\n", "main.py", d)
	detail := func(context.Context, int, string) (*scrape.Detail, error) { return d, nil }
	var out bytes.Buffer
	// hint -> float: within eps, AC
	if err := testCmd(context.Background(), &out, cfg, cache, detail, nil, path, testOpts{}); err != nil || !strings.Contains(out.String(), "float") {
		t.Fatalf("hint should select float: %v\n%s", err, out.String())
	}
	// saved mode beats the hint: tokens -> WA
	out.Reset()
	saved := func(int, string) string { return "tokens" }
	if err := testCmd(context.Background(), &out, cfg, cache, detail, saved, path, testOpts{}); exitCode(err) != 1 || !strings.Contains(out.String(), "tokens") {
		t.Fatalf("saved mode should win: %v\n%s", err, out.String())
	}
}

func TestStressCmd(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 missing")
	}
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	d := &scrape.Detail{TimeLimitMS: 2000, MemoryLimitMB: 256}
	cfg, path, cache, _ := setup(t, "n=int(input())\nprint(n if n!=7 else 0)\n", "main.py", d)
	detail := func(context.Context, int, string) (*scrape.Detail, error) { return d, nil }
	dir := filepath.Dir(path)
	os.WriteFile(filepath.Join(dir, "brute.py"), []byte("print(int(input()))\n"), 0o644)
	os.WriteFile(filepath.Join(dir, "gen.py"), []byte("import sys,random\nprint(random.Random(int(sys.argv[1])).randint(1,10))\n"), 0o644)
	var out bytes.Buffer
	err := stressCmd(context.Background(), &out, cfg, cache, detail, nil, path, 500, 20*time.Second, 0, 0, 0)
	if exitCode(err) != 1 || !strings.Contains(out.String(), "MISMATCH at seed") {
		t.Fatalf("%v\n%s", err, out.String())
	}
	os.WriteFile(path, []byte("print(int(input()))\n"), 0o644)
	out.Reset()
	if err := stressCmd(context.Background(), &out, cfg, cache, detail, nil, path, 20, 20*time.Second, 0, 0, 0); err != nil || !strings.Contains(out.String(), "no counterexample in 20") {
		t.Fatalf("%v\n%s", err, out.String())
	}
}

func TestStressDelegatedMatchesHeadless(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 missing")
	}
	d := &scrape.Detail{TimeLimitMS: 2000, MemoryLimitMB: 256}
	cfg, path, cache, detail := setup(t, "print(int(input())*2)\n", "main.py", d)
	dir := filepath.Dir(path)
	os.WriteFile(filepath.Join(dir, "gen.py"), []byte("import sys\nprint(int(sys.argv[1]))\n"), 0o644)
	os.WriteFile(filepath.Join(dir, "brute.py"), []byte("n=int(input())\nprint(n*2 if n!=5 else 0)\n"), 0o644)

	var headless bytes.Buffer
	hErr := stressCmd(context.Background(), &headless, cfg, cache, detail, nil, path, 20, 20*time.Second, 0, 0, 0)

	sock := shortSock(t)
	srv, err := ipc.Listen(sock)
	if err != nil {
		t.Fatal(err)
	}
	defer srv.Close()
	attached := make(chan tui.ExternalRun, 1)
	go srv.Serve(stressHandler(cfg, cache, detail, nil, func(r tui.ExternalRun) { attached <- r }))

	var delegated bytes.Buffer
	handled, dErr := delegateStress(context.Background(), &delegated, sock, path, 20, 20*time.Second, 0, 0, 0)
	if !handled || exitCode(hErr) != 1 || exitCode(dErr) != 1 {
		t.Fatalf("handled=%v headless=%v delegated=%v", handled, hErr, dErr)
	}
	if !strings.Contains(headless.String(), "MISMATCH at seed 5") || headless.String() != delegated.String() {
		t.Fatalf("headless:\n%s\ndelegated:\n%s", headless.String(), delegated.String())
	}
	if r := <-attached; r.Stress == nil {
		t.Fatal("TUI should get the stress stream")
	}
}

func TestStressHelpersMissingUntilBothExist(t *testing.T) {
	cfg, path, _, _ := setup(t, "", "main.py", nil)
	ref := workspace.Ref{Contest: 1, Index: "A", Lang: "python", Path: path}
	gen, brute, missing := stressHelpers(cfg, ref)
	if !missing || filepath.Base(gen) != "gen.py" || filepath.Base(brute) != "brute.py" {
		t.Fatalf("%s %s %v", gen, brute, missing)
	}
	os.WriteFile(gen, nil, 0o644)
	if _, _, missing := stressHelpers(cfg, ref); !missing {
		t.Fatal("brute still missing")
	}
	os.WriteFile(brute, nil, 0o644)
	if _, _, missing := stressHelpers(cfg, ref); missing {
		t.Fatal("both exist")
	}
}

func TestPerLanguageTimeAndFloatOverrides(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 missing")
	}
	cfg, path, cache, _ := setup(t, "a,b=map(int,input().split())\nprint(a+b)\n", "main.py", sumDetail)
	cfg.TimeMultiplier = 1.0
	cfg.FloatEps = 1e-6
	py := cfg.Lang["python"]
	py.TimeMultiplier = 2.5
	py.FloatEps = 1e-8
	cfg.Lang["python"] = py
	ref := workspace.Ref{Contest: 1, Index: "A", Lang: "python", Path: path}
	spec, err := buildSpec(cfg, cache, ref, sumDetail, "")
	if err != nil {
		t.Fatalf("buildSpec: %v", err)
	}
	if spec.Multiplier != 2.5 || spec.FloatEps != 1e-8 {
		t.Fatalf("language overrides not applied: Multiplier=%v FloatEps=%v", spec.Multiplier, spec.FloatEps)
	}
}

func TestPerLanguageMemoryOverride(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 missing")
	}
	cfg, path, cache, _ := setup(t, "", "main.py", sumDetail)
	py := cfg.Lang["python"]
	py.MemoryMultiplier = 2.0
	cfg.Lang["python"] = py
	ref := workspace.Ref{Contest: 1, Index: "A", Lang: "python", Path: path}
	spec, err := buildSpec(cfg, cache, ref, sumDetail, "")
	if err != nil {
		t.Fatalf("buildSpec: %v", err)
	}
	// sumDetail has MemoryLimitMB = 256, so with 2x multiplier should be 512
	if spec.MemoryMB != 512 {
		t.Fatalf("memory override not applied: expected 512, got %d", spec.MemoryMB)
	}
}

func TestParseTestArgs(t *testing.T) {
	f, o, ok := parseTestArgs([]string{"-v", "a.cpp", "-t", "sample-2"})
	if !ok || f != "a.cpp" || !o.verbose || strings.Join(o.only, ",") != "sample-2" {
		t.Fatalf("got %q %+v %v", f, o, ok)
	}
	for _, bad := range [][]string{{}, {"-t"}, {"a", "b"}, {"a", "-x"}} {
		if _, _, ok := parseTestArgs(bad); ok {
			t.Errorf("%v accepted", bad)
		}
	}
}

func TestReporterVerboseShowsAllSections(t *testing.T) {
	var b bytes.Buffer
	r := &reporter{out: &b, verbose: true}
	r.event(runner.Event{Kind: runner.TestFinished, Result: runner.Result{Name: "s1", Verdict: runner.AC, Input: "1 2\n", Expected: "3\n", Output: "dbg\n3\n", Stderr: "x = 1\n"}})
	for _, w := range []string{"input:\n    1 2", "expected:\n    3", "stdout:\n    dbg\n    3", "stderr:\n    x = 1"} {
		if !strings.Contains(b.String(), w) {
			t.Errorf("missing %q in %q", w, b.String())
		}
	}
}

func TestReporterExplainsCrash(t *testing.T) {
	var b bytes.Buffer
	r := &reporter{out: &b}
	r.event(runner.Event{Kind: runner.TestFinished, Result: runner.Result{Name: "s1", Verdict: runner.RE, ExitCode: -1, Signal: "SIGFPE"}})
	if !strings.Contains(b.String(), "why: Arithmetic error") {
		t.Errorf("no hint in %q", b.String())
	}
}
