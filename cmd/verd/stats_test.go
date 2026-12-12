package main

import (
	"bytes"
	"encoding/json"
	"path/filepath"
	"testing"
)

func TestStatsOfflineCLI(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("XDG_DATA_HOME", dir)
	t.Setenv("XDG_CONFIG_HOME", dir)
	var out bytes.Buffer
	if err := run([]string{"api", "stats"}, &out); err != nil || !bytes.Contains(out.Bytes(), []byte(`"total":0`)) {
		t.Fatalf("empty dashboard: %s %v", out.String(), err)
	}
	path := filepath.Join(dir, "card name.svg")
	args := []string{"stats", "export", "--output", path, "--json", "--include-profile", "--include-problems"}
	for i := 0; i < 2; i++ {
		out.Reset()
		err := run(args, &out)
		var response apiResponse
		if json.Unmarshal(out.Bytes(), &response) != nil || response.Version != 1 || response.OK != (i == 0) || (err == nil) != (i == 0) {
			t.Fatalf("save %d: %v %s", i, err, out.String())
		}
	}
}
