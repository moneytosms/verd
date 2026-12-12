package scrape

import (
	"fmt"
	"html"
	"strings"
	"unicode"

	"charm.land/glamour/v2"
	"charm.land/glamour/v2/ansi"
	"charm.land/glamour/v2/styles"
	"github.com/JohannesKaufmann/html-to-markdown/v2/converter"
	"github.com/JohannesKaufmann/html-to-markdown/v2/plugin/base"
	"github.com/JohannesKaufmann/html-to-markdown/v2/plugin/commonmark"
	"github.com/JohannesKaufmann/html-to-markdown/v2/plugin/strikethrough"
	"github.com/PuerkitoBio/goquery"
)

// Options configures how Render lays out and styles statements.
type Options struct {
	Width    int      // cap statement width (0 = unlimited)
	Margin   int      // left margin in columns
	Spacing  string   // compact|normal|relaxed
	Headings string   // plain|bold|bar|underline
	Math     string   // unicode|raw
	Emphasis bool     // render italics/bold
	Palette  *Palette // reading colours (nil = the theme's own)
}

// DefaultOptions returns the standard options.
func DefaultOptions() Options {
	return Options{Margin: 1, Spacing: "normal", Headings: "bar", Math: "unicode", Emphasis: true}
}

// getStyleConfig loads a glamour style by name and applies heading/margin preferences.
func getStyleConfig(name string, o Options) *ansi.StyleConfig {
	baseCfg, ok := styles.DefaultStyles[name]
	if !ok {
		return nil
	}
	cfg := *baseCfg // copy to avoid mutating the shared default
	if cfg.Document.Margin != nil {
		m := uint(o.Margin)
		cfg.Document.Margin = &m
	}
	// Apply heading styles
	applyHeadingStyle(&cfg, o.Headings)
	if !o.Emphasis { // plain text for *italic* and **bold** (some fonts render them badly)
		off := false
		cfg.Emph.Italic, cfg.Strong.Bold = &off, &off
	}
	if o.Palette != nil {
		applyPalette(&cfg, *o.Palette)
	}
	return &cfg
}

// applyHeadingStyle sets the heading display based on preference.
func applyHeadingStyle(cfg *ansi.StyleConfig, style string) {
	headings := []*ansi.StyleBlock{&cfg.H1, &cfg.H2, &cfg.H3, &cfg.H4, &cfg.H5, &cfg.H6}
	// Glamour stores these defaults as pointers. Never write through one:
	// switching styles in another pane must not change an ongoing render.
	for _, h := range headings {
		bold := style != "plain"
		h.Bold = &bold
		h.Prefix, h.Suffix = "", ""
		if style == "bar" {
			h.Prefix = "▌ "
		}
		if style == "bar" || style == "underline" {
			h.Suffix = "\n" + strings.Repeat("─", 40)
		}
	}
}

// Render turns a stored statement into styled terminal text wrapped to width, using a glamour style name.
// Order matters: TeX first (html-to-markdown would escape `_` and `\`), then markdown, then glamour.
func Render(statementHTML string, width int, style string, o Options) (string, error) {
	doc, err := goquery.NewDocumentFromReader(strings.NewReader(statementHTML))
	if err != nil {
		return "", err
	}
	st := doc.Find(".problem-statement")
	st.Find(".header, .sample-tests, .sample-test").Remove() // shown separately
	prepStatement(st)
	renderMath(st, o.Math)
	body, err := st.Html()
	if err != nil {
		return "", err
	}
	md := converter.NewConverter(converter.WithPlugins(
		base.NewBasePlugin(), commonmark.NewCommonmarkPlugin(), strikethrough.NewStrikethroughPlugin(),
	))
	markdown, err := md.ConvertString(body)
	if err != nil {
		return "", err
	}
	markdown = stripControl(markdown)

	// Apply spacing preference by adding/removing blank lines between blocks
	markdown = applySpacing(markdown, o.Spacing)

	// Determine render width
	renderWidth := width
	if capped(width, o) {
		renderWidth = o.Width
	}
	out, err := renderGlamour(markdown, renderWidth, style, o)
	if err != nil {
		return "", err
	}

	// Center narrow content if width was capped
	if capped(width, o) {
		out = centerText(out, width, o.Width, o.Margin)
	}

	return strings.TrimRight(out, "\n"), nil
}

// capped reports whether the statement is narrower than the pane.
func capped(width int, o Options) bool { return o.Width > 0 && o.Width < width }

// scriptTags maps HTML sup/sub to the Unicode scripts used by the TeX path.
var scriptTags = []struct{ tag, from, to, mark string }{
	{"sup", supFrom, supTo, "^"},
	{"sub", subFrom, subTo, "_"},
}

// prepStatement rewrites statement HTML that markdown cannot carry as is.
func prepStatement(st *goquery.Selection) {
	st.Find("script,style,noscript").Remove()
	// Polygon emits presentation spans rather than semantic HTML. Preserve
	// their children (including nested styles) for the Markdown renderer.
	for _, style := range []struct{ selector, tag string }{
		{".tex-font-style-bf, .tex-font-style-bold", "strong"},
		{".tex-font-style-it, .tex-font-style-italic", "em"},
		{".tex-font-style-tt, .tex-font-style-t, .tex-font-style-verb", "code"},
		{".tex-font-style-sout, .tex-font-style-strike", "del"},
		{".tex-font-style-underline, .tex-font-style-emph, u", "em"},
	} {
		st.Find(style.selector).WrapInnerHtml("<" + style.tag + "></" + style.tag + ">")
	}
	st.Find(".section-title").Each(func(_ int, s *goquery.Selection) {
		s.ReplaceWithHtml("<h3>" + html.EscapeString(s.Text()) + "</h3>")
	})
	// HTML <sup>/<sub> (10<sup>9</sup>) would flatten to "109": use Unicode scripts like the TeX path.
	for _, sc := range scriptTags {
		st.Find(sc.tag).Each(func(_ int, s *goquery.Selection) {
			s.ReplaceWithHtml(html.EscapeString(script(s.Text(), sc.from, sc.to, sc.mark)))
		})
	}
	replaceImages(st)
	flattenTables(st)
}

// replaceImages leaves a token paragraph where each image goes.
// Each image becomes its own paragraph holding ImageToken(i), so the caller can draw the i-th
// image (ImageURLs) there, or turn the token into "[image]" when it cannot.
func replaceImages(st *goquery.Selection) {
	st.Find("img").Each(func(i int, s *goquery.Selection) {
		s.ReplaceWithHtml("<p><a href=\"" + html.EscapeString(statementImageURL(s)) + "\">" + ImageToken(i) + "</a></p>")
	})
}

// flattenTables turns each table into one paragraph per row (Codeforces tex-tabular):
// preserve a visible cell boundary even in a narrow terminal.
func flattenTables(st *goquery.Selection) {
	// Work inside out so nesting cannot duplicate the inner rows. Keep
	// markup within each cell: Text() loses links, code and image captions.
	tables := st.Find("table")
	for i := tables.Length() - 1; i >= 0; i-- {
		t := tables.Eq(i)
		var rows strings.Builder
		t.ChildrenFiltered("caption").Each(func(_ int, caption *goquery.Selection) {
			inner, _ := caption.Html()
			rows.WriteString("<div>" + inner + "</div>")
		})
		t.Find("tr").Each(func(_ int, tr *goquery.Selection) {
			var cells []string
			tr.ChildrenFiltered("td, th").Each(func(_ int, td *goquery.Selection) {
				inner, _ := td.Html()
				cells = append(cells, strings.TrimSpace(inner))
			})
			rows.WriteString("<div>" + strings.Join(cells, " │ ") + "</div>")
		})
		if rows.Len() > 0 {
			t.ReplaceWithHtml(rows.String())
		}
	}
}

// Convert only ordinary text nodes: a stray delimiter must not swallow
// tags, modify a link target or turn literal code into a formula. Plain
// clients read the same tree, replacing the display breaks with newlines.
func renderMath(st *goquery.Selection, mode string) {
	conv := mathCode(mode)
	st.Find("*").AddSelection(st).Not("pre, code, pre *, code *, script, style").Contents().Each(func(_ int, n *goquery.Selection) {
		if goquery.NodeName(n) != "#text" || !strings.Contains(n.Get(0).Data, "$$$") {
			return
		}
		escaped := html.EscapeString(n.Get(0).Data)
		rendered := mathSpans(escaped, conv, "<div>", "</div>")
		n.ReplaceWithHtml(rendered)
	})
}

// mathCode renders one formula as code. Unicode can expand a matrix into rows; latex and raw show the source.
func mathCode(math string) func(latex string) string {
	return func(latex string) string {
		// The HTML parser escaped the formula when serializing the statement.
		latex = html.UnescapeString(latex)
		text := latex
		if math != "latex" && math != "raw" {
			if rows := mathRows(latex); len(rows) > 0 {
				var lines strings.Builder
				for _, row := range rows {
					lines.WriteString("<div><code>" + html.EscapeString(row) + "</code></div>")
				}
				return lines.String()
			}
			text = unicodeMath(latex)
		}
		return "<code>" + html.EscapeString(text) + "</code>"
	}
}

// stripControl drops terminal control characters (keeps newline and tab): server text must not smuggle escapes past glamour.
func stripControl(s string) string {
	return strings.Map(func(r rune) rune {
		if unicode.IsControl(r) && r != '\n' && r != '\t' {
			return -1
		}
		return r
	}, s)
}

// renderGlamour styles markdown for the terminal, wrapped to width.
func renderGlamour(markdown string, width int, style string, o Options) (string, error) {
	var rendererOpts []glamour.TermRendererOption
	if cfg := getStyleConfig(style, o); cfg != nil {
		rendererOpts = append(rendererOpts, glamour.WithStyles(*cfg))
	} else {
		rendererOpts = append(rendererOpts, glamour.WithStylePath(style))
	}
	rendererOpts = append(rendererOpts, glamour.WithWordWrap(width))

	r, err := glamour.NewTermRenderer(rendererOpts...)
	if err != nil {
		return "", err
	}
	return r.Render(markdown)
}

// applySpacing adjusts blank lines between paragraphs based on preference.
func applySpacing(markdown string, spacing string) string {
	// This is a simple approach: collapse all multiple blank lines, then add back per preference
	lines := strings.Split(markdown, "\n")
	var out []string
	blankCount := 0
	for _, line := range lines {
		if strings.TrimSpace(line) == "" {
			blankCount++
		} else {
			// Add appropriate blank lines based on spacing preference
			if blankCount > 0 {
				numBlanks := 0
				switch spacing {
				case "compact":
					numBlanks = 0
				case "normal":
					numBlanks = 1
				case "relaxed":
					numBlanks = 2
				}
				for i := 0; i < numBlanks; i++ {
					out = append(out, "")
				}
			}
			out = append(out, line)
			blankCount = 0
		}
	}
	return strings.Join(out, "\n")
}

// centerText centers narrow content inside a wider pane.
func centerText(text string, paneWidth int, contentWidth int, margin int) string {
	lines := strings.Split(text, "\n")
	out := make([]string, len(lines))
	for i, line := range lines {
		// Preserve empty lines
		if strings.TrimSpace(line) == "" {
			out[i] = ""
		} else {
			// Add margin + padding to reach pane width
			padding := (paneWidth - margin - contentWidth) / 2
			if padding < 0 {
				padding = 0
			}
			spaces := strings.Repeat(" ", margin+padding)
			out[i] = spaces + line
		}
	}
	return strings.Join(out, "\n")
}

// absImage makes an image address usable outside the page: statements store them as the site wrote
// them ("//espresso.codeforces.com/x.png", "/predownloaded/x.png", CSES "/file/<hash>").
func absImage(src string) string {
	switch {
	case strings.HasPrefix(src, "//"):
		return "https:" + src
	case strings.HasPrefix(src, "/file/"):
		return "https://cses.fi" + src
	case strings.HasPrefix(src, "/"):
		return "https://codeforces.com" + src
	}
	return src
}

// ImageToken is the text left in a rendered statement where its i-th image goes.
func ImageToken(i int) string { return fmt.Sprintf("VERDIMG%dZ", i) }

// ImageURLs are the addresses of a statement's images, in the order of their tokens.
func ImageURLs(statementHTML string) []string {
	doc, err := goquery.NewDocumentFromReader(strings.NewReader(statementHTML))
	if err != nil {
		return nil
	}
	var out []string
	doc.Find(".problem-statement").Find(".header, .sample-tests, .sample-test, script, style, noscript").Remove()
	doc.Find(".problem-statement img").Each(func(_ int, s *goquery.Selection) {
		out = append(out, statementImageURL(s))
	})
	return out
}

// statementImageURL keeps image token numbering and fetch addresses in sync,
// including lazy-loaded diagrams whose src is an inline placeholder.
func statementImageURL(s *goquery.Selection) string {
	for _, key := range []string{"src", "data-src", "data-original"} {
		src := strings.TrimSpace(s.AttrOr(key, ""))
		if src != "" && !strings.HasPrefix(strings.ToLower(src), "data:") {
			return absImage(src)
		}
	}
	return ""
}
