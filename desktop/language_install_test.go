package main

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"context"
	"errors"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/moneytosms/verd/internal/config"
)

func TestLanguageChoice(t *testing.T) {
	a := isolated(t, "")
	root := filepath.Join(os.Getenv("HOME"), "verd")
	source := filepath.Join(root, "1", "A", "main.py")
	selected := filepath.Join(t.TempDir(), "trusted server")
	if err := os.WriteFile(selected, []byte("#!/bin/sh\nexit 0\n"), 0700); err != nil {
		t.Fatal(err)
	}
	a.pickServer = func() (string, error) { return selected, nil }
	a.trustTool = func(string) bool { return false }
	for _, args := range [][]string{{"python", "pyright"}, {"python", "stdio"}} {
		if requireResult(t, a.Request("languageTools", args))["changed"] != false {
			t.Fatal("cancelled install")
		}
	}
	if _, e := os.Stat(config.Dir()); !os.IsNotExist(e) {
		t.Fatal("wrote config before approval")
	}
	for _, args := range [][]string{{"python", "/tmp/program"}, {"python", "stdio", "-c"}, {"cpp", "pyright"}, {"../../evil", "plain"}, {"python", "clangd"}} {
		requireFailure(t, a.Request("languageTools", args), "arguments")
	}
	a.trustTool = func(prompt string) bool { return strings.Contains(prompt, "trusted server") }
	requireResult(t, a.Request("languageTools", []string{"python", "stdio"}))
	exe, args, e := managedLanguageTool("python", source)
	real, _ := filepath.EvalSymlinks(selected)
	if e != nil || exe != real || !slices.Equal(args, []string{"--stdio"}) {
		t.Fatal(exe, args, e)
	}
	requireResult(t, a.Request("languageTools", []string{"cpp", "clangd"}))
	if exe, args, e = managedLanguageTool("c", source); e != nil || exe != real || args != nil {
		t.Fatal(exe, args, e)
	}
	if err := os.WriteFile(selected, []byte("replaced"), 0700); err != nil {
		t.Fatal(err)
	}
	if _, _, e = managedLanguageTool("python", source); e == nil {
		t.Fatal("accepted changed server")
	}
	requireResult(t, a.Request("languageTools", []string{"python", "system"}))
	if exe, _, e = managedLanguageTool("python", source); e != nil || exe != "" {
		t.Fatal(exe, e)
	}
	if e = os.MkdirAll(root, 0700); e != nil {
		t.Fatal(e)
	}
	selected = filepath.Join(root, "trusted server")
	if e = os.WriteFile(selected, nil, 0700); e != nil {
		t.Fatal(e)
	}
	requireFailure(t, a.Request("languageTools", []string{"python", "plain"}), "tool")
	if e = os.WriteFile(filepath.Join(root, "node"), []byte("node"), 0700); e != nil {
		t.Fatal(e)
	}
	t.Setenv("PATH", root)
	if systemNode(root) != "" {
		t.Fatal("node from workspace")
	}
}

func TestLanguageArchivePolicy(t *testing.T) {
	dir := t.TempDir()
	if !errors.Is(stagePyright(context.Background(), []byte("corrupt"), dir), brokenPackage) {
		t.Fatal("accepted invalid integrity")
	}
	for _, h := range []tar.Header{
		{Name: "package/../escape"}, {Name: "package//absolute"}, {Name: "other/path"},
		{Name: "package/foo", Typeflag: tar.TypeSymlink, Linkname: "/tmp"},
		{Name: "package/foo", Typeflag: tar.TypeLink, Linkname: "package/bar"},
	} {
		var b bytes.Buffer
		gz := gzip.NewWriter(&b)
		tw := tar.NewWriter(gz)
		if err := tw.WriteHeader(&h); err != nil {
			t.Fatal(err)
		}
		if err := tw.Close(); err != nil {
			t.Fatal(err)
		}
		if err := gz.Close(); err != nil {
			t.Fatal(err)
		}
		if err := unpackPyright(context.Background(), b.Bytes(), dir); err == nil {
			t.Fatal("accepted", h)
		}
	}
}

func TestPinnedPyright(t *testing.T) {
	if os.Getenv("VERD_TEST_PYRIGHT_INSTALL") != "1" {
		t.Skip("opt in to official Pyright download")
	}
	a := isolated(t, "")
	a.trustTool = func(prompt string) bool { return strings.Contains(prompt, pyrightRelease) }
	requireResult(t, a.Request("languageTools", []string{"python", "pyright"}))
	src := filepath.Join(os.Getenv("HOME"), "verd", "1", "A", "main.py")
	exe, args, e := managedLanguageTool("python", src)
	if e != nil || !filepath.IsAbs(exe) || len(args) != 2 || args[1] != "--stdio" {
		t.Fatal(exe, args, e)
	}
	if e = os.WriteFile(args[0], []byte("tampered"), 0600); e != nil {
		t.Fatal(e)
	}
	if _, _, e = managedLanguageTool("python", src); !errors.Is(e, brokenPackage) {
		t.Fatal(e)
	}
}
