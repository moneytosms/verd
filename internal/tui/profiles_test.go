package tui

import (
	"maps"
	"path/filepath"
	"slices"
	"testing"

	"github.com/moneytosms/verd/internal/config"
)

func TestProfileEditorKeys(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.toml")
	m := New(nil, "", Deps{ProfilePath: path, BindProfiles: func(d *Deps, langs map[string]config.Lang) { d.Langs = slices.Sorted(maps.Keys(langs)) }})
	press := func(keys ...string) {
		t.Helper()
		for _, k := range keys {
			m, _ = send(m, k)
		}
	}
	press("5", "/", "language_profiles", "enter", "enter")
	if m.profiles == nil {
		t.Fatalf("did not open profiles: %s", plain(m))
	}
	press("a", "sample", "enter", "enter", "pys", "enter", "j", "j", "enter", "go run {src}", "enter", "s")
	if !slices.Contains(m.deps.Langs, "sample") {
		t.Fatalf("profile unavailable after save: %s", plain(m))
	}
	press("enter", "j", "j", "enter", " arg", "enter", "s")
	cfg, err := config.Load(path)
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(cfg.Lang["sample"].Run, []string{"go", "run", "{src}", "arg"}) {
		t.Fatalf("edit failed: %s", plain(m))
	}
	press("d", "n")
	if !slices.Contains(m.deps.Langs, "sample") {
		t.Fatal("delete not cancelled")
	}
	press("d", "y", "esc")
	if m.profiles != nil || slices.Contains(m.deps.Langs, "sample") {
		t.Fatal("remove or close failed")
	}
}
