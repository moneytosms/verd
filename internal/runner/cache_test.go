package runner

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

func TestCompileCacheIncludesLocalHeaders(t *testing.T) {
	need(t, "gcc")
	f := newFixture(t)
	src := f.write("main.c", "#include \"outer.h\"\n#include <stdio.h>\nint main(void){printf(\"%d\\n\", N);}\n")
	f.write("outer.h", "#include \"constant value.h\"\n")
	f.write("constant value.h", "#define N 1\n")
	tests := []workspace.Test{f.test("sample-1", "", "1\n")}
	for i, want := range []struct {
		output string
		cached bool
	}{{"1", false}, {"1", true}, {"2", false}, {"2", true}} {
		if i == 2 {
			f.write("constant value.h", "#define N 2\n")
		}
		res, ev := f.run(src, "c", tests, nil)
		if len(res) != 1 || strings.TrimSpace(res[0].Output) != want.output || ev[1].Cached != want.cached {
			t.Fatalf("step %d: got %+v compile=%+v", i, res, ev[1])
		}
	}
	if err := os.Remove(filepath.Join(f.dir, "outer.h")); err != nil {
		t.Fatal(err)
	}
	_, ev := f.run(src, "c", tests, nil)
	if ev[1].Cached || ev[1].Err == "" {
		t.Fatal("deleting a dependency must not reuse the last successful build")
	}
}

func TestBuildTracksCompilerPath(t *testing.T) {
	f := newFixture(t)
	src := f.write("main.foo", "identical")
	l := config.Lang{Compile: []string{"verd-cc", "{bin}", "{src}"}, Run: []string{"{bin}"}}
	for i := range 2 {
		dir := t.TempDir()
		if err := os.WriteFile(filepath.Join(dir, "verd-cc"), []byte("#!/bin/sh\ncp \"$2\" \"$1\"\n"), 0o755); err != nil {
			t.Fatal(err)
		}
		t.Setenv("PATH", dir+string(os.PathListSeparator)+os.Getenv("PATH"))
		for _, hit := range []bool{false, true} {
			if _, cached, err := Build(context.Background(), l, src, f.cache); err != nil || cached != hit {
				t.Fatalf("compiler %d: got cached=%v, want %v, err=%v", i, cached, hit, err)
			}
		}
	}
}

func TestSuiteIdentity(t *testing.T) {
	f := newFixture(t)
	s := Spec{Solution: f.write("main.py", "print(1)"), Tests: []workspace.Test{f.test("sample-1", "", "1\n")}, Mode: Tokens}
	key := func() string { return (&run{spec: s}).suiteKey() }
	before := key()
	s.Only = []string{"sample-1"}
	if before == "" || key() != before {
		t.Fatal("same suite must be reusable across partial reruns")
	}
	f.write("main.py", "print(2)")
	after := key()
	if before == after {
		t.Fatal("interpreted source changes must invalidate cached verdicts")
	}
	f.write("sample-1.ans", "2\n")
	if key() == after {
		t.Fatal("changed expected output must invalidate cached verdicts")
	}
	after = key()
	s.Mode = Exact
	if key() == after {
		t.Fatal("changed comparison mode must invalidate cached verdicts")
	}
}
