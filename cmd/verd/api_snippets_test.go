package main

import (
	"os"
	"path/filepath"
	"slices"
	"testing"

	"github.com/moneytosms/verd/internal/config"
)

func TestAPISnippets(t *testing.T) {
	isolatedAPI(t)
	own := filepath.Join(config.Default().SnippetsPath(), "library", "cpp", "mine.cpp")
	os.MkdirAll(filepath.Dir(own), 0o755)
	os.WriteFile(own, []byte("// my helper\nint mine;\n"), 0o644)
	var r apiSnippetsResult
	expectAPI(t, 0, "", &r, "snippets", "cpp")
	i := slices.IndexFunc(r.Snippets, func(s apiSnippet) bool { return s.Name == "mine" })
	if r.Lang != "cpp" || len(r.Snippets) < 2 || i < 0 || r.Snippets[i].Description != "my helper" {
		t.Fatalf("%+v", r)
	}
	expectAPI(t, 2, "invalid_arguments", nil, "snippets")
	expectAPI(t, 2, "invalid_arguments", nil, "snippets", "nope")
}
