package main

import (
	"context"
	"crypto/sha256"
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
)

func isolated(t testing.TB, cli string) *App {
	t.Helper()
	home := t.TempDir()
	for _, key := range []string{"HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_CACHE_HOME", "XDG_RUNTIME_DIR"} {
		t.Setenv(key, filepath.Join(home, key))
	}
	app := newApp(cli, nil)
	t.Cleanup(app.close)
	return app
}

func requireResult(t testing.TB, r payload) payload {
	t.Helper()
	result, ok := r["result"].(payload)
	if !ok || r["ok"] != true {
		t.Fatalf("unexpected response: %v", r)
	}
	return result
}
func requireFailure(t testing.TB, r payload, code string) {
	t.Helper()
	e, ok := r["error"].(payload)
	if !ok || r["ok"] != false || e["code"] != code {
		t.Fatalf("want %s, got %v", code, r)
	}
}

func TestBindings(t *testing.T) {
	typ := reflect.TypeOf((*App)(nil))
	if typ.NumMethod() != 2 || typ.Method(0).Name != "Cancel" || typ.Method(1).Name != "Request" {
		t.Fatal("additional public methods expose new native capabilities")
	}
	for _, file := range []string{"index.html", "app.js", "styles.css"} {
		b, err := assets.ReadFile("frontend/" + file)
		if err != nil || len(b) == 0 {
			t.Fatal(file, err)
		}
	}
}

func TestArguments(t *testing.T) {
	cases := [][]string{
		{"list", "--query", "$(date); two words", "--source", "cses", "--status", "attempted", "--limit", "500", "--offset", "10", "--max-rating", "1200", "--refresh"},
		{"problem", "https://codeforces.com/gym/123/problem/A"},
		{"problem", "0First"}, {"problem", "cses:1068"}, {"edit", "1900A", "--lang", "cpp"}, {"edit", "1900A", "--lang", "cpp", "--short", "--indent", "tab"},
		{"doctor"}, {"test", "/tmp/a b/main.py"}, {"learn", "--lang", "python"},
		{"replay", "run", "/tmp/a/main.py"}, {"redo", "add", "/tmp/a/main.py", "read it again"},
	}
	for _, args := range cases {
		result, ok := command(args[0], args[1:])
		want := append([]string{"api"}, args...)
		if slices.Contains([]string{"redo", "learn", "replay"}, args[0]) {
			want = append(slices.Clone(args), "--json")
		}
		if !ok || !slices.Equal(want, result) {
			t.Errorf("%q became %q", args, result)
		}
	}
	for _, args := range [][]string{
		{"submit", "--force"}, {"uninstall"}, {"config", "set", "workspace", "/"}, {"sh", "-c", "true"},
		{"list", "--query", "--here"}, {"list", "--limit", "0"}, {"list", "--limit", "501"},
		{"list", "--query", "x", "--query", "y"}, {"list", "--refresh", "yes"}, {"list", "--offset", "-1"},
		{"list", "--query", "bad\x00"}, {"problem", "https://other.example/contest/1/problem/A"},
		{"problem", "https://codeforces.com.evil/problemset/problem/1/A"}, {"edit", "--here"},
		{"edit", "1A", "--lang", "../../tmp"}, {"redo", "add", "/x", "--json"}, {"test", "relative"},
		{"replay", "list", "/x"}, {"pair", "--debug"}, {"learn", "--lang", "-h"}, {"doctor", "more"},
	} {
		if _, ok := command(args[0], args[1:]); ok {
			t.Errorf("accepted %q", args)
		}
	}
}

func TestBundle(t *testing.T) {
	dir := t.TempDir()
	exe, cli := filepath.Join(dir, "verd-desktop"), filepath.Join(dir, "verd")
	t.Setenv("VERD_CLI", "relative")
	if _, err := locateCLI(exe, ""); err == nil {
		t.Fatal("accepted relative executable")
	}
	data := []byte("fixture")
	sum := fmt.Sprintf("%x", sha256.Sum256(data))
	if err := os.WriteFile(cli, data, 0755); err != nil {
		t.Fatal(err)
	}
	if got, err := locateCLI(exe, sum); err != nil || got != cli {
		t.Fatal(got, err)
	}
	t.Setenv("VERD_CLI", cli)
	if _, err := locateCLI(exe, "wrong"); err == nil {
		t.Fatal("fell back to unverified executable")
	}
	if path, err := locateCLI(exe, ""); err != nil || path != cli {
		t.Fatal(path, err)
	}
}

func TestHandoff(t *testing.T) {
	app := isolated(t, "")
	app.listen(false)
	requireFailure(t, app.Request("pair", nil), "bridge")
	calls := 0
	app.notify = func() { calls++ }
	p := cf.Problem{ContestID: 123, Index: "A", Gym: true}
	if app.enqueue(p) != nil || app.enqueue(p) == nil || calls != 1 {
		t.Fatal("expected exactly one queued preview")
	}
	r := requireResult(t, app.Request("handoff", nil))
	if r["id"] != "123A" || r["url"] != "https://codeforces.com/gym/123/problem/A" {
		t.Fatal(r)
	}
	if requireResult(t, app.Request("handoff", nil))["id"] != "" {
		t.Fatal("duplicate handoff")
	}
}

func TestWorkspace(t *testing.T) {
	app := isolated(t, "")
	root := t.TempDir()
	app.choose = func() (string, error) { return root, nil }
	if requireResult(t, app.Request("workspace", nil))["workspace"] != root {
		t.Fatal("not set")
	}
	cfg, err := config.Load(configPath())
	if err != nil || cfg.Workspace != root {
		t.Fatal(err, cfg.Workspace)
	}
	file := filepath.Join(root, "0", "First", "main.py")
	if err := os.MkdirAll(filepath.Dir(file), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(file, nil, 0644); err != nil {
		t.Fatal(err)
	}
	requireFailure(t, app.Request("open", []string{file}), "file")
	requireFailure(t, app.Request("test", []string{file}), "file")
	app.remember(success(payload{"items": []any{payload{"path": file}}}))
	if !app.authorized(file) {
		t.Fatal("prepared file unavailable")
	}
	if err := os.Remove(file); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(configPath(), file); err != nil {
		t.Fatal(err)
	}
	requireFailure(t, app.Request("test", []string{file}), "file")
	app.choose = func() (string, error) { return "", nil }
	requireResult(t, app.Request("workspace", nil))
	if cfg, _ := config.Load(configPath()); cfg.Workspace != root {
		t.Fatal("cancellation changed workspace")
	}
}

func TestBoundsAndCancel(t *testing.T) {
	var out boundedOutput
	_, _ = out.Write(make([]byte, maxOutput+1))
	if out.buf.Len() != maxOutput || !out.overflow {
		t.Fatal("output not bounded")
	}
	app := isolated(t, "")
	defer app.stop()
	ctx, cancel := context.WithCancel(app.ctx)
	app.cancelRun = cancel
	if !app.Cancel() || ctx.Err() != context.Canceled {
		t.Fatal("not cancelled")
	}
	requireFailure(t, execute(ctx, "/bin/sleep", []string{"1"}), "cancelled")
	requireFailure(t, execute(app.ctx, "/bin/echo", []string{"not json"}), "protocol")
	ctx, stop := context.WithTimeout(app.ctx, 50*time.Millisecond)
	defer stop()
	requireFailure(t, execute(ctx, "/bin/sleep", []string{"5"}), "timeout")
}

func actual(t testing.TB) *App {
	t.Helper()
	path := os.Getenv("VERD_TEST_CLI")
	if path == "" {
		t.Skip("set VERD_TEST_CLI to the absolute path of a locally built verd")
	}
	if !filepath.IsAbs(path) {
		t.Fatal("expected absolute path")
	}
	return isolated(t, path)
}

func TestRealCLI(t *testing.T) {
	app := actual(t)
	requireResult(t, app.Request("doctor", nil))
	requireResult(t, app.Request("list", []string{"--limit", "1"}))
	requireResult(t, app.Request("problem", []string{"0First"}))
	edit := requireResult(t, app.Request("edit", []string{"0First", "--lang", "python"}))
	path := edit["path"].(string)
	if r := requireResult(t, app.Request("test", []string{path})); r["verdict"] != "WA" || r["total"] != float64(3) {
		t.Fatal(r)
	}
	requireResult(t, app.Request("redo", []string{"add", path, "try again"}))
	requireResult(t, app.Request("redo", []string{"list"}))
	if err := os.WriteFile(path, []byte("n,k=map(int,input().split())\nprint((n+k-1)//k)\n"), 0644); err != nil {
		t.Fatal(err)
	}
	if r := requireResult(t, app.Request("test", []string{path})); r["verdict"] != "AC" {
		t.Fatal(r)
	}
}

func BenchmarkHandoffEmpty(b *testing.B) {
	app := newApp("", nil)
	defer app.close()
	b.ReportAllocs()
	for b.Loop() {
		requireResult(b, app.Request("handoff", nil))
	}
}

func BenchmarkListProcess(b *testing.B) {
	app := actual(b)
	args := []string{"--limit", "50"}
	requireResult(b, app.Request("list", args))
	b.ReportAllocs()
	for b.Loop() {
		requireResult(b, app.Request("list", args))
	}
}

func TestExportDialog(t *testing.T) {
	app := isolated(t, "")
	calls := 0
	app.save = func(format string) (string, error) { calls++; return "", nil }
	for _, args := range [][]string{
		{"gif", "light", "", ""}, {"svg", "dark", "--output", "/tmp/export"},
		{"svg", "dark", "", "", "/tmp/export.svg"}, {"png", "../x", "", ""},
	} {
		requireFailure(t, app.Request("export", args), "arguments")
	}
	if calls != 0 {
		t.Fatal("opened a dialog for invalid input")
	}
	if r := requireResult(t, app.Request("export", []string{"svg", "light", "", ""})); r["path"] != "" {
		t.Fatal("expected cancellation")
	}
	app.save = func(format string) (string, error) { return "/tmp/nope.html", nil }
	requireFailure(t, app.Request("export", []string{"png", "dark", "profile", "problems"}), "extension")
}

func TestStatsExportCLI(t *testing.T) {
	app := actual(t)
	requireResult(t, app.Request("stats", nil))
	dir := t.TempDir()
	app.save = func(format string) (string, error) { return filepath.Join(dir, "my stats."+format), nil }
	for _, format := range []string{"png", "svg", "pdf"} {
		args := []string{format, "light", "", ""}
		r := requireResult(t, app.Request("export", args))
		path, _ := app.save(format)
		if info, err := os.Stat(path); err != nil || info.Size() == 0 || r["path"] != path {
			t.Fatalf("export %v: %v", r, err)
		}
		if again := app.Request("export", args); again["ok"] != false {
			t.Fatal("overwrote existing file")
		}
	}
}

// Exercise cancellation after the real interpreter has started, not just before
// the native request is dispatched. No generated program can touch the user's files.
func TestCancelRunningCLI(t *testing.T) {
	app := actual(t)
	edit := requireResult(t, app.Request("edit", []string{"0First", "--lang", "python"}))
	path := edit["path"].(string)
	source := "import time\nopen(__file__+'.started','w').close()\ntime.sleep(30)\n"
	if err := os.WriteFile(path, []byte(source), 0644); err != nil {
		t.Fatal(err)
	}
	done := make(chan payload, 1)
	go func() { done <- app.Request("test", []string{path}) }()
	deadline := time.After(12 * time.Second)
	for {
		if _, err := os.Stat(path + ".started"); err == nil {
			break
		}
		select {
		case <-deadline:
			t.Fatal("interpreter never started")
		case r := <-done:
			t.Fatalf("unexpected early finish: %v", r)
		case <-time.After(10 * time.Millisecond):
		}
	}
	requireFailure(t, app.Request("test", []string{path}), "busy")
	requireFailure(t, app.Request("workspace", nil), "busy")
	if !app.Cancel() {
		t.Fatal("missing live run")
	}
	select {
	case r := <-done:
		requireFailure(t, r, "cancelled")
	case <-time.After(5 * time.Second):
		t.Fatal("cancellation did not return promptly")
	}
	if app.Cancel() {
		t.Fatal("stale run after cancellation")
	}
}
