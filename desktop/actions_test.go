package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"
)

func TestNewArguments(t *testing.T) {
	for _, args := range [][]string{
		{"catalog"}, {"insights"}, {"mark", "cses:1068", "clear"}, {"mark", "1900A", "solved"},
		{"account", "tourist"}, {"account", ""}, {"syncHistory"},
	} {
		got, ok := command(args[0], args[1:])
		want := append([]string{"api"}, args...)
		if args[0] == "syncHistory" {
			want = []string{"api", "sync"}
		}
		if !ok || !slices.Equal(got, want) {
			t.Errorf("%q became %q", args, got)
		}
	}
	for _, args := range [][]string{
		{"catalog", "x"}, {"insights", "x"}, {"sync"}, {"edit", "1900A", "--short", "--long"}, {"edit", "1900A", "--indent", "3"}, {"edit", "--indent", "2"}, {"syncHistory", "tourist"}, {"mark", "1900A"},
		{"mark", "../x", "solved"}, {"mark", "1900A", "attempted"}, {"account"}, {"account", "a b"},
		{"account", "a\nb"}, {"account", "../x"}, {"account", "-h"}, {"account", strings.Repeat("a", 25)},
		{"cases", "list", "/x"},
	} {
		if _, ok := command(args[0], args[1:]); ok {
			t.Errorf("accepted %q", args)
		}
	}
}

func TestCasesRejected(t *testing.T) {
	app := isolated(t, "/bin/false")
	for _, args := range [][]string{
		nil, {"list"}, {"list", "/x", "y"}, {"run", "/x"}, {"delete", "/x"}, {"delete", "/x", "sample-1"},
		{"delete", "/x", "../custom-1"}, {"save", "/x", "sample-1", "a", "b"}, {"save", "/x", "", "a"},
		{"save", "/x", "", "a\x00", "b"}, {"save", "/x", "", "a", "\xff"}, {"save", "/x", "", strings.Repeat("a", 1<<20+1), ""},
	} {
		requireFailure(t, app.Request("cases", args), "arguments")
	}
	// Not prepared through this app, including traversal.
	for _, path := range []string{"/etc/passwd", "relative/main.cpp", "/tmp/../etc/main.cpp"} {
		requireFailure(t, app.Request("cases", []string{"list", path}), "file")
	}
}

func TestRawEnvelope(t *testing.T) {
	app := isolated(t, "")
	reply := func(line string) payload {
		return executeRaw(app.ctx, "/bin/echo", []string{line})
	}
	r := reply(`{"schema_version":1,"ok":true,"result":{"rows":[]}}`)
	if raw, ok := r["result"].(json.RawMessage); !ok || r["ok"] != true || string(raw) != `{"rows":[]}` {
		t.Fatal(r)
	}
	requireFailure(t, reply(`{"schema_version":1,"ok":false,"error":{"code":"store","message":"x"}}`), "store")
	for _, bad := range []string{"not json", `{"schema_version":2,"ok":true,"result":{}}`, `{"schema_version":1,"ok":true}`,
		`{"schema_version":1,"ok":true,"result":[]}`, `{"schema_version":1,"ok":false,"error":{}}`, `{"schema_version":1,"ok":true,"result":{}`} {
		requireFailure(t, reply(bad), "protocol")
	}
}

func TestNewActionsCLI(t *testing.T) {
	app := actual(t)
	raw, ok := app.Request("catalog", nil)["result"].(json.RawMessage)
	var catalog struct {
		Revision string  `json:"revision"`
		Rows     [][]any `json:"rows"`
	}
	if !ok || json.Unmarshal(raw, &catalog) != nil || catalog.Revision == "" || catalog.Rows == nil {
		t.Fatal(string(raw))
	}
	requireResult(t, app.Request("insights", nil))
	requireFailure(t, app.Request("syncHistory", nil), "account")
	if r := requireResult(t, app.Request("account", []string{"tourist"})); r["handle"] != "tourist" {
		t.Fatal(r)
	}
	if r := requireResult(t, app.Request("insights", nil)); r["handle"] != "tourist" {
		t.Fatal(r)
	}
	requireResult(t, app.Request("account", []string{""}))
	if r := requireResult(t, app.Request("mark", []string{"cses:1068", "solved"})); r["status"] != "solved" {
		t.Fatal(r)
	}
	path := requireResult(t, app.Request("edit", []string{"0First", "--lang", "python"}))["path"].(string)
	before := len(requireResult(t, app.Request("cases", []string{"list", path}))["tests"].([]any))
	saved := requireResult(t, app.Request("cases", []string{"save", path, "", "7 3\n", "3\n"}))
	tests := saved["tests"].([]any)
	last := tests[len(tests)-1].(payload)
	if len(tests) != before+1 || last["name"] != saved["name"] || last["input"] != "7 3\n" || last["expected"] != "3\n" {
		t.Fatal(saved)
	}
	after := requireResult(t, app.Request("cases", []string{"delete", path, saved["name"].(string)}))
	if len(after["tests"].([]any)) != before {
		t.Fatal(after)
	}
	// A solution swapped for a link loses its authorization.
	if err := os.Remove(path); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(filepath.Join(filepath.Dir(path), "tests"), path); err != nil {
		t.Fatal(err)
	}
	requireFailure(t, app.Request("cases", []string{"list", path}), "file")
}

// The startup reads answer one request each and expire quickly.
func TestWarmAnswersOnce(t *testing.T) {
	app := isolated(t, "/bin/false")
	warmed := success(payload{"rows": "warm"})
	answer := make(chan payload, 1)
	answer <- warmed
	app.warmed, app.warmedAt = map[string]chan payload{"catalog": answer}, time.Now()
	if r := app.Request("catalog", nil); r["ok"] != true {
		t.Fatal("warm answer not used:", r)
	}
	if r := app.Request("catalog", nil); r["ok"] == true {
		t.Fatal("warm answer used twice")
	}
	answer <- warmed
	app.warmed, app.warmedAt = map[string]chan payload{"catalog": answer}, time.Now().Add(-time.Minute)
	if r := app.Request("catalog", nil); r["ok"] == true {
		t.Fatal("stale warm answer used")
	}
}
