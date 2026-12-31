package main

import (
	"context"
	"regexp"
	"strings"
	"time"

	"github.com/PuerkitoBio/goquery"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/editorial"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/store"
)

// apiEditorial is what a problem's authors wrote about it, in the order to reveal it.
type apiEditorial struct {
	// ok, none, not-english, unsupported, or unsplit: a post about the whole contest, or one
	// Codeforces fills in only in a browser. Its text is never sent, so nothing leaks.
	Status string             `json:"status"`
	URL    string             `json:"url,omitempty"`
	Parts  []apiEditorialPart `json:"parts"`
}
type apiEditorialPart struct {
	Title string                 `json:"title"`
	Hint  bool                   `json:"hint"`
	Rich  []scrape.StatementNode `json:"rich"`
}

func apiEditorialFor(ctx context.Context, cfg config.Config, s *store.Store, client *cf.Client, args []string) (apiEditorial, error) {
	r := apiEditorial{Parts: []apiEditorialPart{}}
	if len(args) != 1 {
		return r, usageError("expected one problem ID")
	}
	if strings.HasPrefix(args[0], "cses:") {
		r.Status = string(editorial.Unsupported)
		return r, nil
	}
	p, err := editorialProblem(cfg, args[0])
	if err != nil {
		return r, err
	}
	res, err := editorial.Load(ctx, s, client, p, time.Now())
	if err != nil {
		return r, problemError("editorial", err)
	}
	r.Status, r.URL = string(res.Status), res.URL
	if res.Status != editorial.OK {
		return r, nil
	}
	if !res.Whole {
		r.Parts = editorialParts(res)
	}
	if len(r.Parts) == 0 {
		r.Status = "unsplit"
	}
	return r, nil
}

// Polls and trivia that authors fold away next to the hints.
var chatter = regexp.MustCompile(`(?i)\b(?:rate|rating|feedback|hacks?|bonus|trivia|fun fact|poll)\b`)

// editorialParts keeps what a reader can use. A spoiler inside another becomes a part of its own,
// so opening a hint never shows the solution tucked into it.
func editorialParts(res *editorial.Result) []apiEditorialPart {
	parts := []apiEditorialPart{}
	add := func(title, html string, least int) {
		if chatter.MatchString(title) {
			return
		}
		doc, err := goquery.NewDocumentFromReader(strings.NewReader(html))
		if err != nil {
			return
		}
		text := strings.TrimSpace(doc.Text())
		if len([]rune(text)) < least || strings.HasPrefix(text, "Tutorial is loading") {
			return
		}
		rich := scrape.RichStatement(`<div class="problem-statement">`+html+`</div>`, res.URL)
		if len(rich) == 0 {
			return
		}
		parts = append(parts, apiEditorialPart{title, strings.Contains(strings.ToLower(title), "hint"), rich})
	}
	var split func(title, html string)
	split = func(title, html string) {
		doc, err := goquery.NewDocumentFromReader(strings.NewReader(html))
		if err != nil {
			return
		}
		type inner struct{ title, html string }
		var nested []inner
		for {
			sp := doc.Find("div.spoiler").First()
			if sp.Length() == 0 {
				break
			}
			body, _ := sp.Find(".spoiler-content").First().Html()
			nested = append(nested, inner{strings.TrimSpace(sp.Find("b.spoiler-title").First().Text()), body})
			sp.Remove()
		}
		rest, _ := doc.Find("body").Html()
		add(title, rest, 1)
		for _, n := range nested {
			split(n.title, n.html)
		}
	}
	for _, b := range res.Blocks {
		if b.Spoiler {
			split(b.Title, b.HTML)
		} else {
			// Loose text is the problem's name and its author, or, in older posts, the explanation.
			add("Explanation", b.HTML, 200)
		}
	}
	return parts
}
