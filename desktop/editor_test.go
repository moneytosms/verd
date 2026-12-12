package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestJudgePage(t *testing.T) {
	for raw, want := range map[string]string{
		"https://codeforces.com/contest/42/problem/B?from=foo#bar": "https://codeforces.com/contest/42/submit/B",
		"https://codeforces.com/gym/42/problem/B":                  "https://codeforces.com/gym/42/submit/B",
		"https://cses.fi/problemset/task/1000/":                    "https://cses.fi/problemset/submit/1000/",
	} {
		if got, err := judgePage(raw); err != nil || got != want {
			t.Error(raw, got, err)
		}
	}
	app := isolated(t, "")
	for _, raw := range []string{"0First", "https://codeforces.com.evil/contest/123/problem/A", "file:///etc/passwd", "https://cses.fi/problemset/task/1/../../x"} {
		requireFailure(t, app.Request("submitPage", []string{raw}), "arguments")
	}
}

func TestEditorAuthorization(t *testing.T) {
	app := isolated(t, "")
	root := t.TempDir()
	app.choose = func() (string, error) { return root, nil }
	requireResult(t, app.Request("workspace", nil))
	path := filepath.Join(root, "0", "First", "main.py")
	if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, nil, 0644); err != nil {
		t.Fatal(err)
	}
	r := success(payload{"path": path, "id": "0First", "lang": "python"})
	app.remember(r)
	requireFailure(t, app.Request("read", []string{path}), "file")
	app.prepare(r)
	hash := strings.Repeat("a", 64)
	for _, args := range [][]string{
		{path, "bad", "code"}, {path, hash, strings.Repeat("a", 1<<20+1)},
		{path, hash, "bad\x00text"}, {path, hash, "a", "--here"},
	} {
		requireFailure(t, app.Request("save", args), "arguments")
	}
	requireFailure(t, app.Request("read", []string{configPath()}), "file")
}

func TestRealEditorCLI(t *testing.T) {
	app := actual(t)
	edit := requireResult(t, app.Request("edit", []string{"0First", "--lang", "python"}))
	path := edit["path"].(string)
	before := requireResult(t, app.Request("read", []string{path}))
	rev := before["revision"].(string)
	source := "# $(not an argument)\n# --here\nprint('✨')\n"
	saved := requireResult(t, app.Request("save", []string{path, rev, source}))
	if saved["revision"] == rev || saved["source"] != source {
		t.Fatal(saved)
	}
	if stale := app.Request("save", []string{path, rev, "stale"}); stale["ok"] != false {
		t.Fatal("stale revision saved")
	}
	got, err := os.ReadFile(path)
	if err != nil || string(got) != source {
		t.Fatal(string(got), err)
	}
}

func TestJudgeWindowRequiresNativeHelper(t *testing.T) {
	app := isolated(t, "")
	url := "https://codeforces.com/contest/42/problem/B"
	// No executable is bound in an unbundled go test binary.
	for _, mode := range []string{"compact", "remember"} {
		requireFailure(t, app.Request("submitPage", []string{url, mode}), "window")
	}
	for _, args := range [][]string{{}, {url, "--remember"}, {url, "compact", "remember"}, {url, "file:///"}} {
		requireFailure(t, app.Request("submitPage", args), "arguments")
	}
}
