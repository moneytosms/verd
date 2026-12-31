package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/scrape"
)

type catalogResult struct {
	Revision string   `json:"revision"`
	Tags     []string `json:"tags"`
	Rows     [][]any  `json:"rows"`
}

func TestAPICatalogArchive(t *testing.T) {
	isolatedAPI(t)
	var r catalogResult
	expectAPI(t, 0, "", &r, "catalog")
	if r.Tags == nil || r.Rows == nil || len(r.Rows) != 0 {
		t.Fatal(r)
	}
	s, err := openStore()
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	if err := s.AddProblems([]cf.Problem{
		{ContestID: 1900, Index: "A", Name: `Say "hi" \ é`, Rating: 800, Tags: []string{"dp", "a&b"}, SolvedCount: 7},
		{ContestID: 1900, Index: "B", Name: "Plain", Tags: []string{"math", "dp"}},
		{ContestID: 2000, Index: "A", Name: "Running"},
		{ContestID: 1068, Index: "cses", Name: "Weird Algorithm"},
	}); err != nil {
		t.Fatal(err)
	}
	if err := s.SaveContests([]cf.Contest{{ID: 2000, Name: "Now", Phase: "CODING"}}, time.Now()); err != nil {
		t.Fatal(err)
	}
	sub := func(id int64, index, verdict string) cf.Submission {
		x := cf.Submission{ID: id, Verdict: verdict}
		x.Problem.ContestID, x.Problem.Index = 1900, index
		return x
	}
	if err := s.SaveSubmissions([]cf.Submission{sub(1, "A", "WRONG_ANSWER"), sub(2, "A", "OK"), sub(3, "B", "")}); err != nil {
		t.Fatal(err)
	}
	if err := s.SetMark(1068, "cses", true); err != nil {
		t.Fatal(err)
	}
	expectAPI(t, 0, "", &r, "catalog")
	var page apiPage
	expectAPI(t, 0, "", &page, "list")
	if len(r.Rows) != len(page.Problems) || r.Revision == "" {
		t.Fatal(r)
	}
	statuses := []string{"unsolved", "attempted", "solved"}
	for i, p := range page.Problems {
		row := r.Rows[i]
		if len(row) != 8 || row[0] != p.ID || row[1] != p.Source || row[2] != p.Name || int(row[3].(float64)) != p.Rating || statuses[int(row[5].(float64))] != p.Status {
			t.Fatal(row, p)
		}
		tags := row[4].([]any)
		if len(tags) != len(p.Tags) {
			t.Fatal(row, p)
		}
		for j, n := range tags {
			if r.Tags[int(n.(float64))] != p.Tags[j] {
				t.Fatal(row, p)
			}
		}
		url := row[7].(string)
		if url == "" {
			url = "https://codeforces.com/problemset/problem/" + strings.TrimRight(p.ID, "AB") + "/" + p.ID[len(p.ID)-1:]
		}
		if url != p.URL {
			t.Fatal(row, p)
		}
	}
	old := r.Revision
	expectAPI(t, 0, "", &r, "catalog")
	if r.Revision != old {
		t.Fatal("unstable revision")
	}
	var m apiMarkResult
	expectAPI(t, 0, "", &m, "mark", "2000a", "solved")
	expectAPI(t, 0, "", &r, "catalog")
	if m.ID != "2000A" || m.Status != "solved" || r.Revision == old {
		t.Fatal(m, r.Revision)
	}
	expectAPI(t, 0, "", &m, "mark", "2000A", "clear")
	if m.Status != "unsolved" {
		t.Fatal(m)
	}
	// Submissions outrank a cleared mark; uncached problems work too.
	expectAPI(t, 0, "", &m, "mark", "1900A", "clear")
	if m.Status != "solved" {
		t.Fatal(m)
	}
	expectAPI(t, 0, "", &m, "mark", "cses:999", "solved")
	if m.ID != "cses:999" || m.Status != "solved" {
		t.Fatal(m)
	}
	expectAPI(t, 2, "invalid_arguments", nil, "mark", "../x", "solved")
	expectAPI(t, 2, "invalid_arguments", nil, "mark", "1A", "attempted")
	expectAPI(t, 2, "invalid_arguments", nil, "catalog", "x")
}

func TestAPIAccountSyncInsights(t *testing.T) {
	isolatedAPI(t)
	var in apiInsightsResult
	expectAPI(t, 0, "", &in, "insights")
	if in.History == nil || in.Days == nil || in.Tags == nil || in.Unsolved == nil || in.Strengths == nil || in.SyncedAt != 0 || in.Rank != "unrated" {
		t.Fatal(in)
	}
	var sync apiSyncResult
	expectAPI(t, 2, "account", &sync, "sync")
	for _, bad := range []string{"a b", "../x", "a\nb", strings.Repeat("a", 25), "a&b"} {
		expectAPI(t, 2, "invalid_arguments", nil, "account", bad)
	}
	var account map[string]string
	expectAPI(t, 0, "", &account, "account", "tourist")
	cfg, err := config.Load(filepath.Join(config.Dir(), "config.toml"))
	if err != nil || cfg.Handle != "tourist" || account["handle"] != "tourist" {
		t.Fatal(cfg.Handle, err)
	}
	now := time.Now().Unix()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		handle := r.URL.Query().Get("handle")
		switch {
		case handle == "nobody":
			w.Write([]byte(`{"status":"FAILED","comment":"not found"}`))
		case strings.HasSuffix(r.URL.Path, "user.rating"):
			w.Write([]byte(`{"status":"OK","result":[{"contestId":1,"oldRating":0,"newRating":1500,"ratingUpdateTimeSeconds":100}]}`))
		default:
			id := map[string]string{"tourist": "1", "other": "2"}[handle]
			json.NewEncoder(w).Encode(map[string]any{"status": "OK", "result": []any{map[string]any{
				"id": json.Number(id), "creationTimeSeconds": now, "verdict": "OK", "problem": map[string]any{"contestId": 1, "index": "A"}}}})
		}
	}))
	defer srv.Close()
	old := apiClient
	t.Cleanup(func() { apiClient = old })
	apiClient = func() *cf.Client { c := cf.New(srv.URL); c.Interval = 0; return c }
	expectAPI(t, 0, "", &sync, "sync")
	if sync.Handle != "tourist" || sync.Submissions != 1 || sync.Rating != 1500 {
		t.Fatal(sync)
	}
	expectAPI(t, 0, "", &in, "insights")
	if in.Solved != 1 || in.Rating != 1500 || in.MaxRating != 1500 || len(in.History) != 1 || in.History[0].Delta != 1500 || in.Streak != 1 || in.SyncedAt < now || len(in.Days) != 1 {
		t.Fatalf("%+v", in)
	}
	// An unknown handle keeps the cache; a different one replaces it.
	expectAPI(t, 0, "", &account, "account", "nobody")
	expectAPI(t, 2, "refresh", &sync, "sync")
	expectAPI(t, 0, "", &in, "insights")
	if in.Submissions != 1 {
		t.Fatal(in)
	}
	expectAPI(t, 0, "", &account, "account", "other")
	expectAPI(t, 0, "", &sync, "sync")
	expectAPI(t, 0, "", &in, "insights")
	if in.Submissions != 1 {
		t.Fatal("histories of two handles mixed", in)
	}
	expectAPI(t, 0, "", &account, "account", "")
	expectAPI(t, 2, "account", &sync, "sync")
}

func TestAPICases(t *testing.T) {
	isolatedAPI(t)
	s, err := openStore()
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	if err := s.SaveDetail(1900, "A", &scrape.Detail{Statement: "x", Samples: []scrape.Sample{{Input: "1\n2\n", Output: "3\n"}}}, time.Now()); err != nil {
		t.Fatal(err)
	}
	var sol apiSolution
	expectAPI(t, 0, "", &sol, "edit", "1900A")
	tests := filepath.Join(filepath.Dir(sol.Path), "tests")
	if err := os.RemoveAll(tests); err != nil {
		t.Fatal(err)
	}
	stdin := func(text string, exit int, code string, out any, args ...string) {
		t.Helper()
		f, err := os.CreateTemp(t.TempDir(), "in")
		if err != nil {
			t.Fatal(err)
		}
		f.WriteString(text)
		f.Seek(0, 0)
		old := os.Stdin
		os.Stdin = f
		defer func() { os.Stdin = old; f.Close() }()
		expectAPI(t, exit, code, out, args...)
	}
	var r apiCases
	expectAPI(t, 0, "", &r, "cases", "list", sol.Path)
	if len(r.Tests) != 1 || r.Tests[0].Name != "sample-1" || r.Tests[0].Custom || r.Tests[0].Input != "1\n2\n" || r.Tests[0].Expected != "3\n" {
		t.Fatal(r)
	}
	stdin(`{"input":"a\nb\n","expected":""}`, 0, "", &r, "cases", "save", sol.Path)
	if r.Name != "custom-1" || len(r.Tests) != 2 || r.Tests[1].Input != "a\nb\n" || !r.Tests[1].Custom {
		t.Fatal(r)
	}
	stdin(`{"input":"c","expected":"d"}`, 0, "", &r, "cases", "save", sol.Path, "--name", "custom-1")
	if r.Name != "custom-1" || r.Tests[1].Expected != "d" {
		t.Fatal(r)
	}
	for _, name := range []string{"sample-1", "../custom-1", "custom-0", "custom-1/../sample-1"} {
		stdin(`{"input":"c","expected":"d"}`, 2, "invalid_arguments", nil, "cases", "save", sol.Path, "--name", name)
		expectAPI(t, 2, "invalid_arguments", nil, "cases", "delete", sol.Path, "--name", name)
	}
	expectAPI(t, 2, "invalid_arguments", nil, "cases", "delete", sol.Path)
	big, _ := json.Marshal(map[string]string{"input": strings.Repeat("x", maxSource+1), "expected": ""})
	for _, bad := range []string{`{"input":"a"}`, `{"input":"a\u0000","expected":""}`, "{\"input\":\"\xff\",\"expected\":\"\"}", `{"input":"","expected":""} {}`, `{"input":"","expected":"","x":1}`, string(big)} {
		stdin(bad, 2, "source", nil, "cases", "save", sol.Path)
	}
	// Long files are previewed and flagged.
	if err := os.WriteFile(filepath.Join(tests, "custom-1.in"), []byte(strings.Repeat("é", maxCaseField)), 0o644); err != nil {
		t.Fatal(err)
	}
	expectAPI(t, 0, "", &r, "cases", "list", sol.Path)
	if c := r.Tests[1]; !c.Truncated || len(c.Input) != maxCaseField || r.Tests[0].Truncated {
		t.Fatal(len(c.Input), c.Truncated)
	}
	// Hard and symbolic links must not reach a sample.
	custom := filepath.Join(tests, "custom-1.in")
	sample := filepath.Join(tests, "sample-1.in")
	for _, link := range []func(string, string) error{os.Link, os.Symlink} {
		os.Remove(custom)
		if err := link(sample, custom); err != nil {
			t.Fatal(err)
		}
		stdin(`{"input":"gone","expected":""}`, 2, "workspace", nil, "cases", "save", sol.Path, "--name", "custom-1")
	}
	expectAPI(t, 2, "workspace", nil, "cases", "list", sol.Path)
	os.Remove(custom)
	if b, _ := os.ReadFile(sample); string(b) != "1\n2\n" {
		t.Fatal("sample changed", string(b))
	}
	var del apiCases
	expectAPI(t, 0, "", &del, "cases", "delete", sol.Path, "--name", "custom-1")
	if len(del.Tests) != 1 {
		t.Fatal(del)
	}
	for _, path := range []string{filepath.Join(tests, "..", "..", "..", "..", "main.cpp"), "/etc/passwd", filepath.Join(filepath.Dir(sol.Path), "other.cpp"), sample} {
		expectAPI(t, 2, "workspace", nil, "cases", "list", path)
	}
}

func TestUsualLang(t *testing.T) {
	list := func(names ...string) (subs []cf.Submission) {
		for _, n := range names {
			subs = append(subs, cf.Submission{Language: n})
		}
		return subs
	}
	for want, subs := range map[string][]cf.Submission{
		"cpp":    list("PyPy 3-64", "C++20 (GCC 13-64)", "C++17 (GCC 7-32)"),
		"python": list("Python 3", "PyPy 3-64", "C++20 (GCC 13-64)"),
		"java":   list("Java 21", "JavaScript", "JavaScript"),
		"c":      list("GNU C11"),
		"":       list("Haskell"),
	} {
		if got := usualLang(subs); got != want {
			t.Errorf("got %q, want %q", got, want)
		}
	}
}
