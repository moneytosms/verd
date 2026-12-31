package main

import (
	"context"
	"encoding/json"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/editorial"
)

func TestAPIEditorial(t *testing.T) {
	isolatedAPI(t)
	s, err := openStore()
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	post := `<div class="ttypography"><p><a href="/contest/1900/problem/A">1900A - One</a></p>
<div class="spoiler"><b class="spoiler-title">Hint 1</b><div class="spoiler-content"><p>Look at pairs.</p>
 <div class="spoiler"><b class="spoiler-title">Solution</b><div class="spoiler-content"><p>SECRET sum</p></div></div></div></div>
<div class="spoiler"><b class="spoiler-title">Tutorial</b><div class="spoiler-content"><p>Tutorial is loading...</p></div></div>
<p><a href="/contest/1900/problem/B">1900B - Two</a></p><p>` + strings.Repeat("Sort them first. ", 20) + `</p>
<p><a href="/contest/1900/problem/C">1900C - Three</a></p>
<div class="spoiler"><b class="spoiler-title">Tutorial</b><div class="spoiler-content"><p>Tutorial is loading...</p></div></div></div>`
	ms, _ := json.Marshal([]editorial.Material{{Kind: editorial.Tutorial, Label: "Tutorial", URL: cf.BaseURL + "/blog/entry/7", BlogID: 7, Locale: "en"}})
	if err := s.SaveMaterials(1900, string(ms), time.Now()); err != nil {
		t.Fatal(err)
	}
	if err := s.SaveBlog(&cf.BlogEntry{ID: 7, Title: "Editorial", Locale: "en", Content: post}, time.Now()); err != nil {
		t.Fatal(err)
	}
	get := func(id string) apiEditorial {
		t.Helper()
		r, err := apiEditorialFor(context.Background(), config.Config{}, s, cf.New("http://127.0.0.1:1"), []string{id})
		if err != nil {
			t.Fatal(err)
		}
		return r
	}
	text := func(v any) string { b, _ := json.Marshal(v); return string(b) }
	a := get("1900A")
	if a.Status != "ok" || len(a.Parts) != 2 || !a.Parts[0].Hint || a.Parts[1].Title != "Solution" || a.Parts[1].Hint {
		t.Fatal(text(a))
	}
	if strings.Contains(text(a.Parts[0]), "SECRET") || !strings.Contains(text(a.Parts[1]), "SECRET") {
		t.Fatal("a hint leaked the solution inside it", text(a))
	}
	if b := get("1900B"); b.Status != "ok" || len(b.Parts) != 1 || b.Parts[0].Title != "Explanation" {
		t.Fatal(text(b))
	}
	// Nothing for this problem alone: say so rather than show the others' solutions.
	for _, id := range []string{"1900C", "1900D"} {
		if r := get(id); r.Status != "unsplit" || len(r.Parts) != 0 || r.URL == "" {
			t.Fatal(id, text(r))
		}
	}
	if r := get("cses:1068"); r.Status != "unsupported" {
		t.Fatal(text(r))
	}
}
