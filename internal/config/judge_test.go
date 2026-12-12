package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestCompactJudgePreferences(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.toml")
	c := Default()
	if c.SubmitWindow != "browser" || c.RememberSubmitLogin {
		t.Fatal("compact window or persistent login opted in by default")
	}
	if err := Init(path, false); err != nil {
		t.Fatal(err)
	}
	for k, v := range map[string]string{"submit_window": "compact", "remember_submit_login": "true"} {
		if err := Set(path, k, v); err != nil {
			t.Fatal(err)
		}
		c, err := Load(path)
		if err != nil {
			t.Fatal(err)
		}
		if got, ok := c.Get(k); !ok || got != v {
			t.Fatalf("get %s: %q %v", k, got, ok)
		}
	}
	if err := Set(path, "submit_window", "/arbitrary/program"); err == nil {
		t.Fatal("unexpected helper path")
	}
	if err := Set(path, "remember_submit_login", "maybe"); err == nil {
		t.Fatal("unexpected persistence opt-in")
	}
	if err := os.WriteFile(path, []byte(`submit_window = "wrong"`), 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := Load(path); err == nil {
		t.Fatal("load accepted unknown judge window")
	}
}
