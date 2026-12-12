package runner

import (
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"testing"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

func BenchmarkCachedTestRun(b *testing.B) {
	if _, err := exec.LookPath("g++"); err != nil {
		b.Skip("g++ unavailable")
	}
	dir := b.TempDir()
	write := func(name, content string) string {
		path := filepath.Join(dir, name)
		if err := os.WriteFile(path, []byte(content), 0o600); err != nil {
			b.Fatal(err)
		}
		return path
	}
	spec := Spec{Solution: write("main.cpp", cppSum), Lang: config.Default().Lang["cpp"], CacheDir: b.TempDir(), TimeLimitMS: 2000, MemoryMB: 256,
		Tests: []workspace.Test{{Name: "sum", In: write("sum.in", "1 2\n"), Ans: write("sum.ans", "3\n")}}}
	run := func(warm bool) {
		passed, cached := false, false
		for event := range Run(context.Background(), spec) {
			if event.Kind == CompileFinished {
				cached = event.Cached
			}
			if event.Kind == Done {
				passed = event.Verdict == AC
			}
		}
		if !passed || (warm && !cached) {
			b.Fatal("expected AC and a warm compile cache after the first run")
		}
	}
	run(false)
	for b.Loop() {
		run(true)
	}
}

func BenchmarkSuiteIdentity(b *testing.B) {
	d := b.TempDir()
	r := run{spec: Spec{Solution: filepath.Join(d, "main.py")}}
	if err := os.WriteFile(r.spec.Solution, []byte("print(42)"), 0600); err != nil {
		b.Fatal(err)
	}
	for i := 0; i < 12; i++ {
		t := workspace.Test{Name: strconv.Itoa(i), In: filepath.Join(d, strconv.Itoa(i)+".in"), Ans: filepath.Join(d, strconv.Itoa(i)+".ans")}
		for _, f := range []string{t.In, t.Ans} {
			if err := os.WriteFile(f, []byte("42\n"), 0600); err != nil {
				b.Fatal(err)
			}
		}
		r.spec.Tests = append(r.spec.Tests, t)
	}
	key := r.suiteKey()
	if key == "" {
		b.Fatal("no key")
	}
	for b.Loop() {
		if r.suiteKey() != key {
			b.Fatal("unstable cache identity")
		}
	}
}
