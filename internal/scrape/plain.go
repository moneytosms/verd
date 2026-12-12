package scrape

import (
	"strings"

	"github.com/PuerkitoBio/goquery"
)

// PlainStatement converts cached HTML to unstyled, unwrapped text for editor
// clients. It never executes or passes through HTML or remote image URLs.
func PlainStatement(raw string) (string, error) {
	doc, err := goquery.NewDocumentFromReader(strings.NewReader(raw))
	if err != nil {
		return "", err
	}
	body := doc.Find(".problem-statement").First()
	if body.Length() == 0 {
		body = doc.Find("body")
	}
	body.Find(".header,.sample-tests,.sample-test,script,style,noscript").Remove()
	body.Find("img").ReplaceWithHtml("<span>[image on original page]</span>")
	prepStatement(body)
	renderMath(body, "unicode")
	body.Find("li").PrependHtml("• ")
	body.Find("br").ReplaceWithHtml("\n")
	body.Find("p,h1,h2,h3,h4,li,pre,div").Each(func(_ int, el *goquery.Selection) {
		el.BeforeHtml("\n")
		el.AfterHtml("\n")
	})
	text := stripControl(body.Text())
	lines := strings.Split(text, "\n")
	out := lines[:0]
	for _, line := range lines {
		if strings.TrimSpace(line) != "" {
			out = append(out, strings.TrimRight(line, " \t"))
		}
	}
	return strings.TrimSpace(strings.Join(out, "\n")), nil
}
