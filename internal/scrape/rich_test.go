package scrape

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
)

func TestRichStatement(t *testing.T) {
	fixture := `<div class="problem-statement"><div class="header">duplicate title</div><div class="section-title">Input</div><p>10<sup>5</sup><span class="tex-font-style-bf">bold</span><span class="tex-font-style-it">em</span><span class="tex-font-style-tt">$$$untouched$$$</span> $$$x &lt; y$$$</p>
    <ul><li><a href="/contest/1">round</a></li></ul>
    <table><tr><th colspan="2">Costs</th></tr><tr><td rowspan="2">1</td><td>2</td></tr></table>
    <pre>&lt;tag&gt;<br>print()</pre><img src="data:image/png;base64,placeholder" data-src="//espresso.codeforces.com/example.png" alt="Graph">
    <script>alert('bad')</script><iframe src="/page">bad</iframe><span onclick="bad" style="background:url(bad)">safe</span><a href="javascript:bad">safe</a><div class="sample-tests">duplicate samples</div></div>`
	nodes := RichStatement(fixture, "https://codeforces.com/problemset/problem/1/A")
	b, _ := json.Marshal(nodes)
	s := string(b)
	for _, str := range []string{"strong", "em", "code", "h3", "sup", "table", "https://codeforces.com/contest/1", "https://espresso.codeforces.com/example.png", "Graph", "$$$untouched$$$", "$$$x \\u003c y$$$", `"rows":2`, `"cols":2`, "print()"} {
		if !strings.Contains(s, str) {
			t.Errorf("missing %q in %s", str, s)
		}
	}
	for _, str := range []string{"bad", "duplicate", "javascript", "onclick", "iframe", "style", "script", "placeholder"} {
		if strings.Contains(s, str) {
			t.Errorf("unexpected %q in %s", str, s)
		}
	}
	for _, large := range []string{strings.Repeat("<div>", 60) + "nest", strings.Repeat("<br>", 12001), strings.Repeat("x", 600000)} {
		if RichStatement(large, "") != nil {
			t.Fatal("oversize tree did not fall back")
		}
	}
}

func TestRichRealProblems(t *testing.T) {
	for _, tc := range []struct{ file, needle string }{{"1900A", "https://espresso.codeforces.com/"}, {"1A", "legacy"}, {"1167B", "strong"}} {
		raw, err := os.ReadFile("testdata/" + tc.file + ".html")
		if err != nil {
			t.Fatal(err)
		}
		nodes := RichStatement(string(raw), "https://codeforces.com/")
		b, _ := json.Marshal(nodes)
		if !strings.Contains(string(b), tc.needle) {
			t.Errorf("%s missing %s: %.300s", tc.file, tc.needle, b)
		}
	}
}
