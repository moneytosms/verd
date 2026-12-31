package main

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"

	"github.com/moneytosms/verd/internal/config"
)

func TestPreferencesPersistence(t *testing.T) {
	app := isolated(t, "/no-cli-needed")
	root := t.TempDir()
	if err := config.Set(configPath(), "workspace", root); err != nil {
		t.Fatal(err)
	}
	before, err := os.ReadFile(configPath())
	if err != nil {
		t.Fatal(err)
	}
	if requireResult(t, app.Request("preferences", nil))["exists"] != false {
		t.Fatal("unexpected settings")
	}
	path := filepath.Join(filepath.Dir(configPath()), "desktop.json")
	current := `{"statementWidth":31,"statementView":"visible","testHeight":32,"intelligence":"manual","theme":"dusk","surface":"glass","font":"mono","size":"20","density":"compact","after":"open","spoilers":true,"vim":true,"reduce":false}`
	requireResult(t, app.Request("savePreferences", []string{current}))
	info, err := os.Stat(path)
	if err != nil || info.Mode().Perm() != 0600 {
		t.Fatalf("private file: %v (%v)", info, err)
	}
	reopened := newApp("/no-cli-needed", nil)
	defer reopened.close()
	r := requireResult(t, reopened.Request("preferences", nil))
	p := r["preferences"].(payload)
	if p["theme"] != "dusk" || p["vim"] != true || p["intelligence"] != "manual" || p["statementWidth"] != 31.0 || p["testHeight"] != 32.0 || p["statementView"] != "visible" || len(p) != 13 {
		t.Fatal(r)
	}
	after, err := os.ReadFile(configPath())
	if err != nil || !bytes.Equal(before, after) {
		t.Fatal("changed shared config")
	}
	for _, data := range []string{`{"statementWidth":51}`, `{"statementWidth":29.9}`, `{"testHeight":19}`, `{"testHeight":"32"}`, `{"statementView":false}`, `{"theme":"unknown"}`, `{"intelligence":"other"}`, `{"secret":"test"}`, `{"spoilers":"false"}`, `{"after":{}}`, `{"vim":null}`, `null`, `[]`, `{}` + `{}`, string(bytes.Repeat([]byte(" "), maxPreferences+1))} {
		requireFailure(t, app.Request("savePreferences", []string{data}), "arguments")
	}
	// Vim mappings: up to 4096 bytes of text, however much JSON escapes it.
	save := func(vimrc string) payload {
		data, err := json.Marshal(payload{"theme": "dusk", "vimrc": vimrc})
		if err != nil {
			t.Fatal(err)
		}
		return app.Request("savePreferences", []string{string(data)})
	}
	for _, data := range []string{strings.Repeat("x", maxVimrc+1), "imap\x00jk"} {
		requireFailure(t, save(data), "arguments")
	}
	for _, vimrc := range []string{strings.Repeat("\x01", maxVimrc), "inoremap jk <Esc>\n"} {
		requireResult(t, save(vimrc))
		if got := requireResult(t, reopened.Request("preferences", nil))["preferences"].(payload)["vimrc"]; got != vimrc {
			t.Fatal("mappings lost")
		}
	}
	requireFailure(t, app.Request("savePreferences", []string{`{"vimrc":1}`}), "arguments")
	requireFailure(t, app.Request("preferences", []string{configPath()}), "arguments")
	requireFailure(t, app.Request("savePreferences", []string{path, current}), "arguments")
	if requireResult(t, reopened.Request("preferences", nil))["preferences"].(payload)["theme"] != "dusk" {
		t.Fatal("invalid input affected disk")
	}
}

func TestUnsafePreferences(t *testing.T) {
	for _, kind := range []string{"link", "malformed", "public", "oversize"} {
		t.Run(kind, func(t *testing.T) {
			app := isolated(t, "")
			if err := os.MkdirAll(config.Dir(), 0700); err != nil {
				t.Fatal(err)
			}
			path := filepath.Join(config.Dir(), "desktop.json")
			var err error
			switch kind {
			case "link":
				err = os.Symlink(configPath(), path)
			case "malformed":
				err = os.WriteFile(path, []byte(`{"unrelated":true}`), 0600)
			case "public":
				err = os.WriteFile(path, []byte("{}"), 0600)
				if err == nil {
					err = os.Chmod(path, 0644)
				}
			case "oversize":
				err = os.WriteFile(path, bytes.Repeat([]byte(" "), maxPreferences+1), 0600)
			}
			if err != nil {
				t.Fatal(err)
			}
			requireFailure(t, app.Request("preferences", nil), "preferences")
			requireFailure(t, app.Request("savePreferences", []string{"{}"}), "preferences")
		})
	}
}

func TestPreferenceWritesAreAtomic(t *testing.T) {
	app := isolated(t, "")
	requireResult(t, app.Request("savePreferences", []string{"{}"}))
	var wg sync.WaitGroup
	for i := range 12 {
		wg.Go(func() {
			data := []string{`{"theme":"day"}`, `{"theme":"night"}`}[i%2]
			if r := app.Request("savePreferences", []string{data}); r["ok"] != true {
				t.Error(r)
			}
			if b, err := os.ReadFile(filepath.Join(config.Dir(), "desktop.json")); err != nil || !json.Valid(b) {
				t.Errorf("partial settings %q: %v", b, err)
			}
		})
	}
	wg.Wait()
	files, err := os.ReadDir(config.Dir())
	if err != nil || len(files) != 1 || files[0].Name() != "desktop.json" {
		t.Fatal("unexpected files", files, err)
	}
}
