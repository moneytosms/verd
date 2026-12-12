package scrape

import (
	"net/url"
	"strconv"
	"strings"

	"github.com/PuerkitoBio/goquery"
	"golang.org/x/net/html"
)

// StatementNode is data, never executable markup. No CSS, event handlers,
// element IDs or arbitrary attributes from a remote page cross this boundary.
type StatementNode struct {
	Kind     string          `json:"kind"`
	Text     string          `json:"text,omitempty"`
	URL      string          `json:"url,omitempty"`
	Children []StatementNode `json:"children,omitempty"`
	Cols     int             `json:"cols,omitempty"`
	Rows     int             `json:"rows,omitempty"`
}

// RichStatement preserves the semantic structure needed by graphical readers.
// A malformed or pathological statement falls back to the parallel plain field.
func RichStatement(raw, pageURL string) []StatementNode {
	if len(raw) > 512<<10 {
		return nil
	}
	doc, err := goquery.NewDocumentFromReader(strings.NewReader(raw))
	if err != nil {
		return nil
	}
	body := doc.Find(".problem-statement").First()
	if body.Length() == 0 {
		body = doc.Find("body")
	}
	if body.Length() == 0 {
		return nil
	}
	body.Find(".header,.sample-tests,.sample-test,script,style,noscript,iframe,template,object,embed,form,svg,math").Remove()
	base, _ := url.Parse(pageURL)
	remaining := 12000
	var walk func(*html.Node, int) []StatementNode
	walk = func(parent *html.Node, depth int) []StatementNode {
		var out []StatementNode
		if depth > 48 {
			remaining = -1
			return nil
		}
		for n := parent.FirstChild; n != nil; n = n.NextSibling {
			remaining--
			if remaining < 0 {
				return nil
			}
			if n.Type == html.TextNode {
				if text := stripControl(n.Data); text != "" {
					out = append(out, StatementNode{Kind: "text", Text: text})
				}
				continue
			}
			if n.Type != html.ElementNode || n.Namespace != "" {
				continue
			}
			attrs := map[string]string{}
			for _, a := range n.Attr {
				if a.Namespace == "" {
					attrs[a.Key] = a.Val
				}
			}
			node := StatementNode{Kind: richKind(n.Data, attrs["class"])}
			switch node.Kind {
			case "img":
				for _, key := range []string{"src", "data-src", "data-original"} {
					if u := statementURL(base, attrs[key]); u != "" {
						node.URL = u
						break
					}
				}
				node.Text = stripControl(attrs["alt"])
			case "br", "hr":
			default:
				if node.Kind == "link" {
					node.URL = statementURL(base, attrs["href"])
				}
				if node.Kind == "th" || node.Kind == "td" {
					node.Cols = cellSpan(attrs["colspan"])
					node.Rows = cellSpan(attrs["rowspan"])
				}
				node.Children = walk(n, depth+1)
			}
			out = append(out, node)
		}
		return out
	}
	result := walk(body.Get(0), 0)
	if remaining < 0 {
		return nil
	}
	return result
}

func cellSpan(s string) int {
	if n, err := strconv.Atoi(s); err == nil && n > 1 && n <= 64 {
		return n
	}
	return 0
}

func statementURL(base *url.URL, raw string) string {
	s := strings.TrimSpace(raw)
	if base == nil || base.Scheme != "https" || s == "" || len(s) > 2048 || strings.Contains(s, "\\") {
		return ""
	}
	u, err := base.Parse(s)
	if err != nil || u.Scheme != "https" || u.User != nil || u.Hostname() == "" || u.Port() != "" {
		return ""
	}
	return u.String()
}

func richKind(tag, classes string) string {
	// Preserve ordinary HTML semantics as well as Polygon's TeX class names.
	if tag == "span" || tag == "div" || tag == "p" {
		for _, class := range strings.Fields(classes) {
			switch class {
			case "section-title":
				return "h3"
			case "tex-font-style-bf", "tex-font-style-bold":
				return "strong"
			case "tex-font-style-it", "tex-font-style-sl", "tex-font-style-em", "tex-font-style-italic", "tex-font-style-emph":
				return "em"
			case "tex-font-style-sout", "tex-font-style-strike":
				return "s"
			case "tex-font-style-tt", "tex-font-style-t", "tex-font-style-verb":
				return "code"
			case "tex-font-style-underline":
				return "u"
			case "tex-font-size-small", "tex-font-size-footnotesize":
				return "small"
			case "tex-span":
				return "legacy"
			case "tex-center":
				return "center"
			}
		}
	}
	switch tag {
	case "b":
		return "strong"
	case "i":
		return "em"
	case "tt", "samp", "kbd":
		return "code"
	case "del", "strike":
		return "s"
	case "h1", "h2", "h3", "h4", "h5", "h6":
		return "h3"
	case "a":
		return "link"
	case "p", "div", "strong", "em", "small", "code", "pre", "center", "u", "s", "sub", "sup", "br", "hr", "blockquote", "ul", "ol", "li", "table", "thead", "tbody", "tfoot", "tr", "td", "th", "caption", "img", "figure", "figcaption", "dl", "dd", "dt", "var", "mark":
		return tag
	}
	return "span"
}
