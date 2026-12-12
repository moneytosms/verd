package main

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

func preparedSource(t *testing.T) apiSolution {
	t.Helper()
	isolatedAPI(t)
	var sol apiSolution
	expectAPI(t, 0, "", &sol, "edit", "0First", "--lang", "python")
	return sol
}

func TestSourceEditorLoop(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 unavailable")
	}
	sol := preparedSource(t)
	var first, second apiTestResult
	expectAPI(t, 1, "", &first, "test", sol.Path)
	if first.Verdict != "WA" {
		t.Fatal(first)
	}
	var d, save, after sourceResult
	args := []string{"read", "0First", "--lang", "python", "--expect-path", sol.Path}
	expectAPI(t, 0, "", &d, args...)
	if d.Path != sol.Path || len(d.Revision) != 64 || d.Source == "" {
		t.Fatal(d)
	}
	const source = "# ✓\r\nn,k=map(int,input().split())\r\nprint((n+k-1)//k)\r\n"
	input, err := os.CreateTemp(t.TempDir(), "stdin")
	if err != nil {
		t.Fatal(err)
	}
	defer input.Close()
	if _, err = input.WriteString(source); err != nil {
		t.Fatal(err)
	}
	if _, err = input.Seek(0, 0); err != nil {
		t.Fatal(err)
	}
	original := os.Stdin
	defer func() { os.Stdin = original }()
	os.Stdin = input
	expectAPI(t, 0, "", &save, "save", "0First", "--lang", "python", "--revision", d.Revision, "--expect-path", sol.Path)
	expectAPI(t, 0, "", &after, args...)
	if save != after || after.Source != source || after.Path != sol.Path || d.Revision == after.Revision {
		t.Fatal(after)
	}
	expectAPI(t, 0, "", &second, "test", sol.Path)
	if second.Verdict != "AC" || second.Passed != 3 {
		t.Fatal(second)
	}
}

func TestSourceEditorGuards(t *testing.T) {
	sol := preparedSource(t)
	cfg, err := loadConfig(filepath.Join(t.TempDir(), "missing"))
	if err != nil {
		t.Fatal(err)
	}
	args := []string{"0First", "--lang", "python"}
	d, err := apiSource(cfg, "read", args, nil)
	if err != nil {
		t.Fatal(err)
	}
	save := func(data, code string) {
		t.Helper()
		_, err := apiSource(cfg, "save", append(args, "--revision", d.Revision), strings.NewReader(data))
		var e *apiError
		if !errors.As(err, &e) || e.Code != code {
			t.Fatalf("wanted %s, got %v", code, err)
		}
	}
	expectAPI(t, 2, "invalid_arguments", nil, "read", sol.Path, "--lang", "python")
	expectAPI(t, 2, "invalid_arguments", nil, "save", "0First", "--lang", "python", "--revision", "not-hash")
	expectAPI(t, 2, "workspace", nil, "read", "0First", "--lang", "python", "--expect-path", sol.Path+".bak")
	expectAPI(t, 2, "language", nil, "read", "0First", "--lang", "../python")
	save(strings.Repeat("b", maxSource+1), "source")
	save("a\x00b", "source")
	save("\xff", "source")
	if err = os.WriteFile(sol.Path, []byte("external edit"), 0600); err != nil {
		t.Fatal(err)
	}
	save("my change", "conflict")
	elsewhere := filepath.Join(t.TempDir(), "original")
	if err = os.Rename(sol.Path, elsewhere); err != nil {
		t.Fatal(err)
	}
	for _, link := range []func(string, string) error{os.Symlink, os.Link} {
		if err = link(elsewhere, sol.Path); err != nil {
			t.Fatal(err)
		}
		expectAPI(t, 2, "workspace", nil, "read", "0First", "--lang", "python")
		save("bad", "workspace")
		if err = os.Remove(sol.Path); err != nil {
			t.Fatal(err)
		}
	}
	b, err := os.ReadFile(elsewhere)
	if err != nil || string(b) != "external edit" {
		t.Fatal(string(b), err)
	}
}
