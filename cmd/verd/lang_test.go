package main

import (
	"bytes"
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/moneytosms/verd/internal/config"
)

func TestLanguageCLIAndLocalRun(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 unavailable")
	}
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("XDG_DATA_HOME", t.TempDir())
	var out bytes.Buffer
	cmd := func(args ...string) string {
		t.Helper()
		out.Reset()
		if err := run(append([]string{"lang"}, args...), &out); err != nil {
			t.Fatal(err)
		}
		return out.String()
	}
	cmd("add", "custom", "--ext", "custom", "--run", "python3 {src}")
	if !strings.Contains(cmd("list"), "custom") {
		t.Fatal("missing from list")
	}
	cmd("edit", "custom", "--run", "python3 -O {src}", "--cf-compiler-id", "31")
	if !strings.Contains(cmd("show", "custom"), "python3 -O {src}") {
		t.Fatal("edit not shown")
	}
	root, path, cache, detail := setup(t, "a,b=map(int,input().split())\nprint(a+b if not __debug__ else 0)\n", "main.custom", sumDetail)
	cfg, err := config.Load(filepath.Join(config.Dir(), "config.toml"))
	if err != nil {
		t.Fatal(err)
	}
	cfg.Workspace = root.Workspace
	out.Reset()
	if err := testCmd(context.Background(), &out, cfg, cache, detail, nil, path, testOpts{}); err != nil || !strings.Contains(out.String(), "2/2 AC") {
		t.Fatalf("%v: %s", err, out.String())
	}
	cmd("rm", "custom")
	if strings.Contains(cmd("list"), "custom") {
		t.Fatal("not removed")
	}
	if _, err := os.Stat(path); err != nil {
		t.Fatal("solution removed")
	}
}

func TestCompiledProfileRebuild(t *testing.T) {
	if _, err := exec.LookPath("g++"); err != nil {
		t.Skip("g++ unavailable")
	}
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("XDG_DATA_HOME", t.TempDir())
	root, path, cache, detail := setup(t, "#include <cstdio>\nint main(){int a,b;scanf(\"%d%d\",&a,&b);printf(\"%d\\n\",a+b+DELTA);}", "main.cpp", sumDetail)
	var out bytes.Buffer
	for _, delta := range []string{"1", "0"} {
		if err := run([]string{"lang", "edit", "cpp", "--compile", "g++ -DDELTA=" + delta + " -o {bin} {src}"}, &out); err != nil {
			t.Fatal(err)
		}
		cfg, err := config.Load(filepath.Join(config.Dir(), "config.toml"))
		if err != nil {
			t.Fatal(err)
		}
		cfg.Workspace = root.Workspace
		out.Reset()
		err = testCmd(context.Background(), &out, cfg, cache, detail, nil, path, testOpts{})
		if delta == "1" && (exitCode(err) != 1 || !strings.Contains(out.String(), "WA")) || delta == "0" && err != nil {
			t.Fatalf("delta=%s: %v: %s", delta, err, out.String())
		}
	}
}

func TestLanguageDebugCompileRerun(t *testing.T) {
	if _, err := exec.LookPath("g++"); err != nil {
		t.Skip("g++ unavailable")
	}
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("XDG_DATA_HOME", t.TempDir())
	root, path, cache, detail := setup(t, `#include <cstdio>
int main() {
#ifdef DIAG
    fprintf(stderr, "diagnostic %d\n", DIAG);
#else
    fprintf(stderr, "original\n");
#endif
    puts("0");
}`, "main.cpp", sumDetail)
	var out bytes.Buffer
	for _, flag := range []string{"1", "2"} {
		cmd := "g++ -DDIAG=" + flag + " -o {bin} {src}"
		if err := run([]string{"lang", "edit", "cpp", "--debug-compile", cmd}, &out); err != nil {
			t.Fatal(err)
		}
		out.Reset()
		if err := run([]string{"lang", "show", "cpp"}, &out); err != nil || !strings.Contains(out.String(), "debug_compile = "+cmd) {
			t.Fatalf("show: %v %s", err, out.String())
		}
		cfg, err := config.Load(filepath.Join(config.Dir(), "config.toml"))
		if err != nil {
			t.Fatal(err)
		}
		cfg.Workspace = root.Workspace
		out.Reset()
		err = testCmd(context.Background(), &out, cfg, cache, detail, nil, path, testOpts{verbose: true})
		if exitCode(err) != 1 || !strings.Contains(out.String(), "WA") || !strings.Contains(out.String(), "original") || !strings.Contains(out.String(), "diagnostic "+flag) {
			t.Fatalf("diagnostic %s: %v %s", flag, err, out.String())
		}
	}
}
