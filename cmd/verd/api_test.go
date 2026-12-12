package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/scrape"
)

func isolatedAPI(t *testing.T) string {
	t.Helper()
	root := filepath.Join(t.TempDir(), "home with spaces")
	t.Setenv("HOME", root)
	for _, key := range []string{"XDG_CONFIG_HOME", "XDG_CACHE_HOME", "XDG_DATA_HOME"} {
		t.Setenv(key, filepath.Join(root, key))
	}
	t.Setenv("VERD_NO_REPLAY", "1")
	return filepath.Join(root, "verd")
}

func expectAPI(t *testing.T, exit int, code string, result any, args ...string) {
	t.Helper()
	var buf bytes.Buffer
	err := run(append([]string{"api"}, args...), &buf)
	var ee *exitError
	if (exit == 0 && err != nil) || (exit != 0 && (!errors.As(err, &ee) || ee.code != exit || ee.msg != "")) {
		t.Fatalf("%v: expected exit %d: %#v %s", args, exit, err, buf.String())
	}
	var resp struct {
		Version int             `json:"schema_version"`
		OK      bool            `json:"ok"`
		Error   *apiError       `json:"error"`
		Result  json.RawMessage `json:"result"`
	}
	if err := json.Unmarshal(buf.Bytes(), &resp); err != nil || resp.Version != 1 || resp.OK != (exit != 2) {
		t.Fatalf("%v: %s: %v", args, buf.String(), err)
	}
	if exit == 2 {
		if resp.Error == nil || resp.Error.Code != code || len(resp.Result) > 0 || resp.Error.Message == "" {
			t.Fatal(buf.String())
		}
	} else if err := json.Unmarshal(resp.Result, result); err != nil || resp.Error != nil {
		t.Fatalf("%v: %s", err, buf.String())
	}
}

func TestAPICatalog(t *testing.T) {
	isolatedAPI(t)
	s, err := openStore()
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	if err := s.AddProblems([]cf.Problem{{ContestID: 1900, Index: "A", Name: "Water", Rating: 800}, {ContestID: 1068, Index: "cses", Name: "Weird Algorithm"}}); err != nil {
		t.Fatal(err)
	}
	if err := s.SaveDetail(1900, "A", &scrape.Detail{Statement: "<div class='problem-statement'><p>Hello</p></div>", Samples: []scrape.Sample{{Input: "1", Output: "2"}}}, time.Now()); err != nil {
		t.Fatal(err)
	}
	var page apiPage
	expectAPI(t, 0, "", &page, "list", "--limit", "1", "--offset", "1")
	if page.Total != 2 || len(page.Problems) != 1 || page.Problems[0].ID != "cses:1068" || page.Problems[0].Tags == nil {
		t.Fatal(page)
	}
	expectAPI(t, 0, "", &page, "list", "--query", "--help")
	if page.Total != 0 || page.Problems == nil {
		t.Fatal(page)
	}
	var d apiDetail
	expectAPI(t, 0, "", &d, "problem", "https://codeforces.com/contest/1900/problem/A")
	if d.Name != "Water" || d.Statement != "Hello" || d.URL != "https://codeforces.com/contest/1900/problem/A" || len(d.Samples) != 1 || d.Samples[0].Output != "2" {
		t.Fatal(d)
	}
	if d.Rich != nil {
		t.Fatal("render tree exported without --rich")
	}
	expectAPI(t, 0, "", &d, "problem", "1900A", "--rich")
	if len(d.Rich) != 1 || d.Rich[0].Kind != "p" || d.Statement != "Hello" {
		t.Fatal(d)
	}
	var h apiHealth
	expectAPI(t, 1, "", &h, "doctor")
	if h.Healthy || len(h.Checks) == 0 || !filepath.IsAbs(h.Workspace) || len(h.Languages) == 0 {
		t.Fatal(h)
	}
}

func TestAPIOnlyTrustedTargets(t *testing.T) {
	root := isolatedAPI(t)
	for _, args := range [][]string{{}, {"submit", "1900A"}, {"list", "--limit", "501"}, {"list", "--status", "pending"}, {"list", "--source", "invalid"}, {"problem", "../1900A"}, {"edit", "https://example.org/contest/1900/problem/A"}, {"edit", "1900A", "--here"}, {"test"}, {"doctor", "extra"}} {
		expectAPI(t, 2, "invalid_arguments", nil, args...)
	}
	expectAPI(t, 2, "language", nil, "edit", "1900A", "--lang", "notconfigured")
	expectAPI(t, 2, "workspace", nil, "test", filepath.Join(root, "1900", "A", "brute.cpp"))
	expectAPI(t, 2, "workspace", nil, "test", filepath.Join(root, "1900", "2A", "main.cpp"))
	outside := t.TempDir()
	if err := os.MkdirAll(root, 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(outside, filepath.Join(root, "1900")); err != nil {
		t.Fatal(err)
	}
	expectAPI(t, 2, "workspace", nil, "edit", "1900A")
	entries, err := os.ReadDir(outside)
	if err != nil || len(entries) > 0 {
		t.Fatal(err, entries)
	}
}

func TestAPIOfflineLoop(t *testing.T) {
	if _, err := exec.LookPath("python3"); err != nil {
		t.Skip("python3 unavailable")
	}
	isolatedAPI(t)
	var d apiDetail
	expectAPI(t, 0, "", &d, "problem", "0First")
	if d.Source != "local" || d.URL != "" || len(d.Samples) != 3 {
		t.Fatal(d)
	}
	var sol apiSolution
	expectAPI(t, 0, "", &sol, "edit", "0First", "--lang", "python")
	var first, second apiTestResult
	expectAPI(t, 1, "", &first, "test", sol.Path)
	if first.Verdict != "WA" || first.Passed != 1 || first.Total != 3 || first.Tests[1].Actual != "2\n" || first.Tests[1].Expected != "3\n" {
		t.Fatal(first)
	}
	if err := os.WriteFile(sol.Path, []byte("n,k=map(int,input().split())\nprint((n+k-1)//k)\n"), 0600); err != nil {
		t.Fatal(err)
	}
	expectAPI(t, 0, "", &sol, "edit", "0First", "--lang", "python")
	expectAPI(t, 0, "", &second, "test", sol.Path)
	if second.Verdict != "AC" || second.Passed != 3 || second.Total != 3 || second.Cached || second.Diagnostics == nil {
		t.Fatal(second)
	}
}

func TestAPICompilerDiagnostics(t *testing.T) {
	if _, err := exec.LookPath("g++"); err != nil {
		t.Skip("g++ unavailable")
	}
	isolatedAPI(t)
	var sol apiSolution
	expectAPI(t, 0, "", &sol, "edit", "0First", "--lang", "cpp")
	if err := os.WriteFile(sol.Path, []byte("int main(){return badSymbol;}\n"), 0600); err != nil {
		t.Fatal(err)
	}
	var fail apiTestResult
	expectAPI(t, 1, "", &fail, "test", sol.Path)
	if fail.Verdict != "CE" || fail.CompileError == "" || len(fail.Diagnostics) == 0 || fail.Diagnostics[0].Line != 1 || fail.Diagnostics[0].File != sol.Path {
		t.Fatal(fail)
	}
}
