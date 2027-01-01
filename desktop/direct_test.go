package main

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

func TestContestArguments(t *testing.T) {
	good := [][]string{{"contests"}, {"contests", "--limit", "50", "--query", "div 2", "--when", "past", "--refresh"}, {"contest", "status"}, {"contest", "status", "--refresh"},
		{"contest", "start", "1900"}, {"contest", "start", "1900", "--practice"}, {"contest", "end"}, {"round", "end"}, {"round", "pass", "cses:1068"}, {"round", "pass", "1900A", "--undo"},
		{"round", "start", "1900A", "cses:1068", "--minutes", "60", "--name", "Medium, dp", "--start", "1700000000"}}
	for _, g := range good {
		if argv, ok := command(g[0], g[1:]); !ok || argv[0] != "api" || argv[1] != g[0] {
			t.Error("refused", g, argv)
		}
	}
	bad := [][]string{{"contests", "--when", "soon"}, {"contests", "--query", "--refresh"}, {"contests", "x"}, {"contest"}, {"contest", "start", "-1"}, {"contest", "start", "1900", "--other"},
		{"round", "start"}, {"round", "start", "--minutes", "60", "--name", "x", "--start", "1"}, {"round", "start", "1900A", "--minutes", "60", "--name", "--x", "--start", "1"}, {"round", "pass", "../x"}}
	for _, b := range bad {
		if _, ok := command(b[0], b[1:]); ok {
			t.Error("allowed", b)
		}
	}
}

// Direct submit and the login it needs, with a stand-in for the CLI.
func TestDirectSubmitRunsTheCLI(t *testing.T) {
	dir := t.TempDir()
	cli := filepath.Join(dir, "verd")
	os.WriteFile(cli, []byte(`#!/bin/sh
case "$1" in
login) cat > "`+dir+`/login"; echo 'saved to OS keyring. Set submit_mode = "direct" in the config to use it.' ;;
submit) echo "submitted directly"; echo "Testing on test 2"; [ -f "`+dir+`/fail" ] && { echo "Wrong answer on test 2"; exit 1; }
  [ -f "`+dir+`/broken" ] && { echo "verd: offline" >&2; exit 2; }; echo Accepted; echo "15 ms  3.0 MB" ;;
esac
`), 0o755)
	app := isolated(t, cli)
	app.ctx = context.Background()
	requireFailure(t, app.Request("login", []string{"a=b"}), "arguments")
	requireFailure(t, app.Request("login", []string{"a=b\nx", "UA"}), "arguments")
	if r := requireResult(t, app.Request("login", []string{"a=b; c=d", "Mozilla/5.0 (X11)"})); r["saved"] != "OS keyring" {
		t.Fatal(r)
	}
	if b, _ := os.ReadFile(filepath.Join(dir, "login")); string(b) != "a=b; c=d\nMozilla/5.0 (X11)\n" {
		t.Fatalf("%q", b)
	}

	os.MkdirAll(config.Dir(), 0o700)
	if r := requireResult(t, app.Request("autoMode", []string{"direct"})); r["direct"] != true || r["auto"] != false {
		t.Fatal(r)
	}
	cfg, err := config.Load(configPath())
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(workspace.New(cfg.Workspace).Root, "1900", "A", "main.cpp")
	os.MkdirAll(filepath.Dir(path), 0o755)
	os.WriteFile(path, []byte("int main(){}"), 0o644)
	args := []string{path, "https://codeforces.com/contest/1900/problem/A"}
	requireFailure(t, app.Request("autoSubmit", args), "file")
	app.files[path] = true
	for _, tc := range []struct{ file, verdict, text string }{{"", "OK", "Accepted"}, {"fail", "REJECTED", "Wrong answer on test 2"}, {"broken", "", "offline"}} {
		if tc.file != "" {
			os.WriteFile(filepath.Join(dir, tc.file), nil, 0o644)
		}
		requireResult(t, app.Request("autoSubmit", args))
		var r payload
		for range 200 {
			if r = requireResult(t, app.Request("submitStatus", nil)); r["done"] == true {
				break
			}
			time.Sleep(20 * time.Millisecond)
		}
		if r["done"] != true || r["verdict"] != tc.verdict || !strings.Contains(r["text"].(string), tc.text) {
			t.Fatal(tc, r)
		}
		os.Remove(filepath.Join(dir, tc.file))
	}
}
