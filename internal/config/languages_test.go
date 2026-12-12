package config

import (
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

func TestProfileEditsPreserveTables(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.toml")
	initial := `# Preserve me
handle = "abc"
[lang.python] # comment
run = [
 "python3", "{src}",
] # old flags
unknown_setting = "leave it"
[themes.mine]
base = "terminal"
`
	if err := os.WriteFile(path, []byte(initial), 0600); err != nil {
		t.Fatal(err)
	}
	if err := ChangeLang(path, "edit", "python", map[string]string{"run": `["go", "run", "{src}", "a b"]`, "float_eps": "0.0002"}); err != nil {
		t.Fatal(err)
	}
	cfg, err := Load(path)
	if err != nil {
		t.Fatal(err)
	}
	l := cfg.Lang["python"]
	if l.FloatEps != .0002 || !reflect.DeepEqual(l.Run, []string{"go", "run", "{src}", "a b"}) {
		t.Fatalf("%+v", l)
	}
	b, _ := os.ReadFile(path)
	for _, part := range []string{"# Preserve me", "[lang.python] # comment", "# old flags", `unknown_setting = "leave it"`, `base = "terminal"`} {
		if !strings.Contains(string(b), part) {
			t.Fatalf("lost %s in %s", part, b)
		}
	}
	if err := ChangeLang(path, "rm", "python", nil); err != nil {
		t.Fatal(err)
	}
	cfg, err = Load(path)
	if err != nil || !reflect.DeepEqual(cfg.Lang["python"], Default().Lang["python"]) {
		t.Fatalf("reset: %+v %v", cfg.Lang["python"], err)
	}
}

func TestProfileCRUDAndValidation(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.toml")
	add := map[string]string{"ext": "xyz", "run": "go run {src}", "memory_multiplier": "1.5", "time_multiplier": "2", "cf_compiler_id": "31"}
	if err := ChangeLang(path, "add", "xyz", add); err != nil {
		t.Fatal(err)
	}
	before, _ := os.ReadFile(path)
	for _, bad := range []map[string]string{{"compile": "nonexistent-verd-tool -o {bin} {src}", "run": "{bin}"}, {"compile": "go run {src}", "run": "{bin}"}, {"run": "python3"}, {"run": "nonexistent-verd-tool {src}"}, {"ext": "../xxx"}, {"float_eps": "NaN"}, {"memory_multiplier": "-1"}, {"time_multiplier": "+Inf"}, {"cf_compiler_id": "-2"}, {"strange_field": "x"}, {"run": "{bin}"}, {"ext": "cpp"}, {"template": filepath.Join(t.TempDir(), "missing")}} {
		if err := ChangeLang(path, "edit", "xyz", bad); err == nil {
			t.Fatalf("accepted %+v", bad)
		}
		after, _ := os.ReadFile(path)
		if string(after) != string(before) {
			t.Fatalf("invalid edit changed %s", after)
		}
	}
	if err := ChangeLang(path, "edit", "xyz", map[string]string{"time_multiplier": "3"}); err != nil {
		t.Fatal(err)
	}
	cfg, err := Load(path)
	if err != nil {
		t.Fatal(err)
	}
	l := cfg.Lang["xyz"]
	if l.TimeMultiplier != 3 || l.MemoryMultiplier != 1.5 || l.CFCompilerID != 31 {
		t.Fatalf("%+v", l)
	}
	if err := Set(path, "default_lang", "xyz"); err != nil {
		t.Fatal(err)
	}
	if err := ChangeLang(path, "rm", "xyz", nil); err == nil {
		t.Fatal("removed default")
	}
	if err := Set(path, "default_lang", "cpp"); err != nil {
		t.Fatal(err)
	}
	if err := ChangeLang(path, "rm", "xyz", nil); err != nil {
		t.Fatal(err)
	}
	cfg, err = Load(path)
	if err != nil {
		t.Fatal(err)
	}
	if _, ok := cfg.Lang["xyz"]; ok {
		t.Fatal("profile not removed")
	}
}

func TestProfileToolchains(t *testing.T) {
	look := func(s string) (string, error) {
		if s == "missing" {
			return "", errors.New("not found")
		}
		return s, nil
	}
	for _, name := range []string{"cpp", "python", "go", "rust", "java", "javascript"} {
		l := LangPreset(name)
		if err := CheckLang(l, look); err != nil {
			t.Fatalf("%s: %v", name, err)
		}
	}
	l := LangPreset("go")
	l.Run = []string{"missing", "{bin}"}
	if err := CheckLang(l, look); err == nil {
		t.Fatal("launcher missing")
	}
}

func TestProfileQuotedNameAndInlineGuard(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.toml")
	if err := ChangeLang(path, "add", "c++", map[string]string{"ext": "cxx", "compile": "go build -o {bin} {src}", "run": "{bin}"}); err != nil {
		t.Fatal(err)
	}
	if err := ChangeLang(path, "rm", "c++", nil); err != nil {
		t.Fatal(err)
	}
	original := `lang.xyz = {ext = "xyz", run = ["go", "run", "{src}"]}`
	if err := os.WriteFile(path, []byte(original), 0600); err != nil {
		t.Fatal(err)
	}
	if err := ChangeLang(path, "rm", "xyz", nil); err == nil {
		t.Fatal("unsafe inline edit")
	}
	if b, _ := os.ReadFile(path); string(b) != original {
		t.Fatal("inline profile changed")
	}
}

func TestDebugCompileProfile(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.toml")
	debug := `["go","build","-gcflags=all=-N -l","-o","{bin}","{src}"]`
	if err := ChangeLang(path, "add", "go", map[string]string{"debug_compile": debug}); err != nil {
		t.Fatal(err)
	}
	cfg, err := Load(path)
	if err != nil || cfg.Lang["go"].Fields()["debug_compile"] != debug || !reflect.DeepEqual(cfg.Lang["go"].Compile, LangPreset("go").Compile) {
		t.Fatalf("round trip: %+v %v", cfg.Lang["go"], err)
	}
	for _, value := range []string{"go build {src}", "go build -o {bin}", "verd-missing-debug -o {bin} {src}", `["go",1]`} {
		if err := ChangeLang(path, "edit", "go", map[string]string{"debug_compile": value}); err == nil || !strings.Contains(err.Error(), "debug_compile") {
			t.Fatalf("expected debug_compile error for %q, got %v", value, err)
		}
	}
	if err := ChangeLang(path, "edit", "python", map[string]string{"debug_compile": debug}); err == nil {
		t.Fatal("interpreted profile accepted a diagnostic build")
	}
	if err := ChangeLang(path, "edit", "go", map[string]string{"debug_compile": ""}); err != nil {
		t.Fatal(err)
	}
	cfg, err = Load(path)
	if err != nil || len(cfg.Lang["go"].DebugCompile) != 0 {
		t.Fatalf("reset: %+v %v", cfg.Lang["go"], err)
	}
}
