package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

func TestAsTemplate(t *testing.T) {
	src := "// 4A Watermelon\n// https://codeforces.com/problemset/problem/4/A\n// tom, 2026-12-31\n#include <map>\nint main() {\n    map<int,int> m{{1, 2}};\n    \n}\n// 4A Watermelon stays here\n"
	tmpl := asTemplate(src, 7, cf.Problem{ContestID: 4, Index: "A"}, "tom")
	got, line, err := workspace.RenderTemplate(tmpl, workspace.NewVars(1, "B", "Other", "tom", time.Date(2027, 1, 2, 3, 4, 0, 0, time.UTC)))
	want := strings.Replace(src, "4A Watermelon\n// https://codeforces.com/problemset/problem/4/A\n// tom, 2026-12-31", "1B Other\n// https://codeforces.com/problemset/problem/1/B\n// tom, 2027-01-02", 1)
	if err != nil || got != want || line != 7 {
		t.Fatalf("line %d, err %v\n%s", line, err, got)
	}
}

func TestAPITemplate(t *testing.T) {
	isolatedAPI(t)
	var ref apiSolution
	expectAPI(t, 0, "", &ref, "edit", "0First", "--lang", "cpp")
	file, cfg := ref.Path, config.Default()
	own := filepath.Join(cfg.TemplatesPath(), "cpp.cpp")
	read := func() string { b, _ := os.ReadFile(own); return string(b) }
	do := func(changed bool, args ...string) {
		t.Helper()
		var r apiTemplateResult
		if expectAPI(t, 0, "", &r, append([]string{"template"}, args...)...); r.Changed != changed || r.Lang != "cpp" {
			t.Fatalf("%v: %+v", args, r)
		}
	}
	os.WriteFile(file, []byte("one\n"), 0o644)
	do(false, "undo", file)
	do(true, "save", file, "1")
	if read() != "one{{cursor}}\n" {
		t.Fatalf("saved %q", read())
	}
	os.WriteFile(file, []byte("two\n"), 0o644)
	do(true, "save", file, "1")
	do(true, "undo", file)
	if read() != "one{{cursor}}\n" {
		t.Fatalf("undo left %q", read())
	}
	do(true, "reset", file)
	if read() != "" {
		t.Fatal("reset left the template")
	}
	do(true, "undo", file)
	if read() == "" {
		t.Fatal("undo did not bring it back")
	}
	expectAPI(t, 2, "invalid_arguments", nil, "template", "save", file)
}
