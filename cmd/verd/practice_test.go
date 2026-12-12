package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/practice"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/workspace"
)

func practiceHome(t *testing.T) {
	t.Helper()
	t.Setenv("XDG_DATA_HOME", t.TempDir())
	t.Setenv("XDG_CACHE_HOME", t.TempDir())
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("VERD_NO_REPLAY", "")
}

func TestPracticeOfflineFlow(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip(err)
	}
	practiceHome(t)
	path := filepath.Join(t.TempDir(), "config.toml")
	dir := filepath.Join(t.TempDir(), "my verd")
	if err := os.WriteFile(path, []byte(fmt.Sprintf("workspace = %q\n", dir)), 0600); err != nil {
		t.Fatal(err)
	}
	cfg, err := loadConfig(path)
	if err != nil {
		t.Fatal(err)
	}
	cli := func(code int, args ...string) map[string]any {
		t.Helper()
		var out bytes.Buffer
		err := runPractice(&out, path, append(args, "--json"))
		if exitCode(err) != code {
			t.Fatalf("args %v: exit %v wanted %d: %v %s", args, exitCode(err), code, err, &out)
		}
		var env struct {
			Version int `json:"schema_version"`
			OK      bool
			Result  map[string]any
			Error   map[string]any
		}
		if err := json.Unmarshal(out.Bytes(), &env); err != nil || env.Version != 1 || env.OK != (code != 2) || (code == 2 && env.Error == nil) {
			t.Fatalf("invalid envelope: %s", &out)
		}
		return env.Result
	}
	cli(2, "learn", "--lang", "invalid")
	file := cli(0, "learn", "--lang", "python")["path"].(string)
	if _, _, err := absSolutionProblem(cfg, file); err == nil {
		t.Fatal("local lesson allowed remote submission")
	}
	if _, _, err := absSolutionProblem(cfg, filepath.Join(dir, "1", "A", "brute.py")); err == nil {
		t.Fatal("would submit a different file")
	}
	if _, _, err := absSolutionProblem(cfg, filepath.Join(dir, "1", "A", "main.py")); err != nil {
		t.Fatal(err)
	}
	cli(2, "replay", "run", file)
	cli(2, "redo", "add", filepath.Join(t.TempDir(), "file.py"))
	// A nil detail function would panic if the lesson went online.
	err = testCmd(context.Background(), io.Discard, cfg, config.CacheDir(), nil, nil, file, testOpts{})
	if exitCode(err) != 1 {
		t.Fatalf("starter verdict: %v", err)
	}
	f := cli(0, "replay", "show", file)
	if f["name"] != "sample-2" || f["input"] != "7 3\n" || f["expected"] != "3\n" || f["actual"] != "2\n" || f["id"] != practice.LessonID {
		t.Fatalf("first failure: %+v", f)
	}
	cli(1, "replay", "run", file)
	cli(0, "redo", "add", file, "check remainder")
	cli(0, "redo", "later", file)
	if len(cli(0, "redo")["items"].([]any)) != 1 {
		t.Fatal("queue not persisted")
	}
	if err := os.WriteFile(file, []byte("n,k=map(int,input().split())\nprint((n+k-1)//k)\n"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := testCmd(context.Background(), io.Discard, cfg, config.CacheDir(), nil, nil, file, testOpts{}); err != nil {
		t.Fatal(err)
	}
	// Remove the original sample. The replay must still use the recorded input.
	if err := os.Remove(filepath.Join(filepath.Dir(file), "tests", "sample-2.in")); err != nil {
		t.Fatal(err)
	}
	r := cli(0, "replay", "run", file)
	if r["actual"] != "3\n" || r["revision"] == f["revision"] || cli(0, "replay", "show", file)["revision"] != f["revision"] {
		t.Fatal("replay overwrote original evidence")
	}
	backup := filepath.Join(t.TempDir(), "backup.json")
	cli(0, "redo", "export", backup)
	cli(2, "redo", "export", backup)
	b, err := os.ReadFile(backup)
	var snap struct {
		Workspace string
		Reviews   []practice.Review
		Failures  []practice.Failure
	}
	if err != nil || json.Unmarshal(b, &snap) != nil || snap.Workspace != dir || len(snap.Reviews) != 1 || len(snap.Failures) != 1 || snap.Failures[0].Revision != f["revision"] {
		t.Fatalf("bad export: %s, %v", b, err)
	}
	if st, err := os.Stat(backup); err != nil || st.Mode().Perm()&0077 != 0 {
		t.Fatal("export must be private")
	}
	cli(0, "redo", "done", file)
	cli(0, "replay", "forget", file)
	cli(2, "replay", "show", file)
}

func TestPracticeCapturesFullCaseAndAllowsOptOut(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip(err)
	}
	practiceHome(t)
	in := strings.Repeat("1 ", 17000) + "2\n"
	cfg, path, cache, detail := setup(t, "print(42)\n", "main.py", &scrape.Detail{TimeLimitMS: 2000, Samples: []scrape.Sample{{Input: in, Output: "0\n"}}})
	j, err := openJournal()
	if err != nil {
		t.Fatal(err)
	}
	defer j.Close()
	for _, off := range []bool{true, false} {
		if off {
			t.Setenv("VERD_NO_REPLAY", "1")
		} else {
			t.Setenv("VERD_NO_REPLAY", "")
		}
		err := testCmd(context.Background(), io.Discard, cfg, cache, detail, nil, path, testOpts{})
		if exitCode(err) != 1 {
			t.Fatal(err)
		}
		f, err := j.Load(path)
		if off && err == nil {
			t.Fatal("writes despite opt out")
		}
		if !off && (err != nil || f.Input != in || f.Verdict != runner.WA) {
			t.Fatal("lost full input", err)
		}
	}
}

func TestPracticeStressReplay(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip(err)
	}
	practiceHome(t)
	cfg, path, cache, detail := setup(t, "print(0)\n", "main.py", &scrape.Detail{TimeLimitMS: 2000})
	for name, src := range map[string]string{"gen.py": "import sys\nprint(sys.argv[1])\n", "brute.py": "print(int(input())+1)\n"} {
		if err := os.WriteFile(filepath.Join(filepath.Dir(path), name), []byte(src), 0600); err != nil {
			t.Fatal(err)
		}
	}
	if err := stressCmd(context.Background(), io.Discard, cfg, cache, detail, nil, path, 1, time.Second*10, 1, 0, 0); exitCode(err) != 1 {
		t.Fatal(err)
	}
	j, err := openJournal()
	if err != nil {
		t.Fatal(err)
	}
	defer j.Close()
	f, err := j.Load(path)
	if err != nil || f.Seed != 1 || f.Actual != "0\n" || f.Expected != "2\n" {
		t.Fatalf("%v %+v", err, f)
	}
	ref, err := workspace.New(cfg.Workspace).Resolve(path, cfg.Lang)
	if err != nil {
		t.Fatal(err)
	}
	r, err := replayCase(context.Background(), cfg, ref, f)
	if err != nil || r.Verdict != "WA" {
		t.Fatalf("%v %+v", err, r)
	}
}
