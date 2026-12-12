package scrape

import (
	"os"
	"reflect"
	"strings"
	"testing"

	"github.com/charmbracelet/x/ansi"
)

func TestPolygonStylesMatchSemanticHTML(t *testing.T) {
	for _, pair := range [][2]string{{"bf", "strong"}, {"it", "em"}, {"tt", "code"}, {"sout", "del"}} {
		polygon := `<span class="tex-font-style-` + pair[0] + `">Read this</span>`
		want := "<" + pair[1] + ">Read this</" + pair[1] + ">"
		render := func(s string) string {
			out, err := Render(`<div class="problem-statement"><p>Before `+s+` here.</p></div>`, 90, "dark", DefaultOptions())
			if err != nil {
				t.Fatal(err)
			}
			return out
		}
		if got := render(polygon); got != render(want) || got == render("Read this") {
			t.Errorf("Polygon %s did not render like <%s>", pair[0], pair[1])
		}
	}
}

func TestTableKeepsContentAndImageOrder(t *testing.T) {
	const st = `<div class="problem-statement"><p>Diagram</p><table><caption>Cost</caption><tr><th>First</th><th>Second</th></tr>
		<tr><td><a href="https://example.org/page">link</a></td><td>$$$n^2$$$</td></tr>
		<tr><td><img data-src="//espresso.codeforces.com/a.png"></td><td>after</td></tr></table><img src="data:image/gif;base64,A" data-original="/img/b.png"></div>`
	want := []string{"https://espresso.codeforces.com/a.png", "https://codeforces.com/img/b.png"}
	if u := ImageURLs(st); !reflect.DeepEqual(u, want) {
		t.Fatalf("urls %v", u)
	}
	out, err := Render(st, 120, "notty", DefaultOptions())
	if err != nil {
		t.Fatal(err)
	}
	for _, s := range []string{"Cost", "First │ Second", "n²", "link", "https://example.org/page", "after", ImageToken(0), ImageToken(1), want[0], want[1]} {
		if !strings.Contains(out, s) {
			t.Errorf("missing %q: %q", s, out)
		}
	}
}

func TestMixedSampleFormatsAndLimits(t *testing.T) {
	d, err := Parse([]byte(`<div class="problem-statement"><div class="header"><div class="time-limit"><div class="property-title">time</div><span>750 ms</span></div>
	<div class="memory-limit"><div class="property-title">memory</div>1.5 GB</div></div>
	<div class="sample-test"><div class="input"><pre><div class="test-example-line">2</div><div class="test-example-line">a<br>b</div></pre></div><div class="output"><pre><span>YES</span><br>NO<br></pre></div></div></div>`))
	if err != nil {
		t.Fatal(err)
	}
	if d.TimeLimitMS != 750 || d.MemoryLimitMB != 1536 || len(d.Samples) != 1 || d.Samples[0] != (Sample{"2\na\nb\n", "YES\nNO\n"}) {
		t.Fatalf("%+v", d)
	}
}

func TestReaderRecordedPages(t *testing.T) {
	for _, name := range []string{"1A", "1010A", "1011D", "1167B", "1900A"} {
		b, err := os.ReadFile("testdata/" + name + ".html")
		if err != nil {
			t.Fatal(err)
		}
		d, err := Parse(b)
		if err != nil {
			t.Fatal(err)
		}
		for _, w := range []int{38, 100} {
			out, err := Render(d.Statement, w, "dark", DefaultOptions())
			if err != nil {
				t.Fatal(err)
			}
			out = ansi.Strip(out)
			if strings.TrimSpace(out) == "" || strings.Contains(out, "$$$") || strings.Contains(out, "</span>") || strings.Contains(out, "tex-font-style-") {
				t.Errorf("%s at %d columns: %q", name, w, out)
			}
		}
	}
}
