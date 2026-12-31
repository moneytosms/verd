package big

import (
	"strings"
	"testing"
)

const input = `<div class="input-specification"><div class="section-title">Input</div>`

func TestMake(t *testing.T) {
	for _, tc := range []struct {
		name, statement string
		samples         []string
		n               int // 0: too unclear to try
		starts          string
	}{
		{"array", input + "The first line contains $$$n$$$ and $$$t$$$ ($$$1 \\le n \\le 10^5$$$; $$$1 \\le t \\le 10^9$$$), then $$$a_1, a_2, \\ldots, a_n$$$ ($$$1 \\le a_i \\le 10^4$$$).", []string{"4 5\n3 1 2 1\n", "3 3\n2 2 3\n"}, 100000, "100000 125000\n"},
		{"cases", input + "The first line is the number of test cases <i>t</i> (1 ≤ <i>t</i> ≤ 10<sup>4</sup>). Then <i>n</i> (1 ≤ <i>n</i> ≤ 2·10<sup>5</sup>) and <i>a</i><sub>1</sub> (-10<sup>9</sup> ≤ <i>a</i><sub>i</sub> ≤ 10<sup>9</sup>). It is guaranteed that the sum of n is small.", []string{"2\n3\n1 5 2\n1\n-4\n"}, 200000, "1\n200000\n"},
		{"small", input + "$$$n$$$ ($$$1 \\le n \\le 100$$$) and $$$a_i$$$ ($$$1 \\le a_i \\le 100$$$)", []string{"2\n1 2\n"}, 0, ""},
		{"knapsack", "<p>$$$n$$$ and $$$x$$$</p><ul><li>$$$1 \\le n \\le 1000$$$</li>\n<li>$$$1 \\le x \\le 10^5$$$</li>\n<li>$$$1 \\le h_i, s_i \\le 1000$$$</li></ul>", []string{"4 10\n4 8 5 3\n5 12 8 1\n"}, 1000, "1000 100000\n"},
		{"promise", input + "$$$n$$$ ($$$1 \\le n \\le 10^5$$$), $$$a_i$$$ ($$$1 \\le a_i \\le 100$$$). It is guaranteed that an answer exists.", []string{"2\n1 2\n"}, 0, ""},
		{"unknown shape", input + "$$$n$$$ ($$$1 \\le n \\le 10^5$$$), $$$a_i$$$ ($$$1 \\le a_i \\le 100$$$)", []string{"2\n1 2 3\n"}, 0, ""},
	} {
		all, got := Make(tc.statement, tc.samples), Input{}
		ok := len(all) > 0
		if ok {
			got = all[0]
		}
		if ok != (tc.n > 0) || got.N != tc.n || !strings.HasPrefix(got.Text, tc.starts) {
			t.Errorf("%s: %v %s=%d %.40q", tc.name, ok, got.Name, got.N, got.Text)
		}
	}
}

// What the samples have in common has to hold in the made-up input too.
func TestMakeKeepsOrder(t *testing.T) {
	st := input + "$$$n$$$ ($$$1 \\le n \\le 6000$$$), $$$a_i$$$ ($$$1 \\le a_i \\le 10^9$$$)"
	all := Make(st, []string{"3\n2 5 9\n", "4\n1 6 7 8\n"})
	if len(all) == 0 {
		t.Fatal("not made")
	}
	got := all[0]
	last := 0
	for _, v := range ints(strings.Split(got.Text, "\n")[1]) {
		if v < last || v > 1e9 {
			t.Fatalf("%d after %d", v, last)
		}
		last = v
	}
}

// Queries after the array, and values that keep a loop from stopping early.
func TestMakeQueries(t *testing.T) {
	st := input + "The number of test cases $$$t$$$ ($$$1 \\le t \\le 10^4$$$). $$$n$$$ ($$$1 \\le n \\le 2 \\cdot 10^5$$$), $$$a_i$$$ ($$$1 \\le a_i \\le 10^9$$$), $$$q$$$ ($$$1 \\le q \\le 10^5$$$), then $$$k$$$ and $$$l$$$ ($$$1 \\le l \\le n$$$, $$$1 \\le k \\le 10^9$$$)."
	all := Make(st, []string{"2\n3\n5 7 9\n2\n40 1\n2 3\n2\n4 4\n1\n9 2\n"})
	if len(all) != 3 {
		t.Fatalf("%d inputs", len(all))
	}
	lines := strings.Split(all[1].Text, "\n")
	if lines[1] != "200000" || !strings.HasPrefix(lines[2], "1000000000 1000000000 ") || lines[3] != "100000" || len(lines) != 100005 {
		t.Errorf("%q %.30q %q %d", lines[1], lines[2], lines[3], len(lines))
	}
	for _, l := range lines[4:100004] {
		if v := ints(l); v[0] > 40 || v[1] > 200000 {
			t.Fatal(l)
		}
	}
}

func TestSmall(t *testing.T) {
	const pair = input + "The first line contains $$$n$$$ and $$$k$$$ ($$$1 \\le k \\le n \\le 50$$$). "
	for _, tc := range []struct {
		name, statement string
		samples         []string
		want            string
	}{
		{"array", pair + "Then $$$a_1, \\ldots, a_n$$$ ($$$0 \\le a_i \\le 100$$$).", []string{"8 5\n10 9 8 7 7 7 5 5\n", "4 2\n0 0 0 0\n"}, "1 1\n0\n"},
		{"one number", input + "$$$w$$$ ($$$1 \\le w \\le 100$$$)", []string{"8\n"}, "1\n"},
		{"tests", input + "The number of test cases $$$t$$$ ($$$1 \\le t \\le 1000$$$). Each has $$$n$$$ and $$$k$$$ ($$$2 \\le n \\le 10^9$$$, $$$1 \\le k \\le 10^9$$$).", []string{"2\n3 7\n4 12\n"}, "1\n2 1\n"},
		{"below zero", input + "$$$x$$$ ($$$-10^9 \\le x \\le 10^9$$$)", []string{"8\n"}, "0\n"},
		{"the sample already", input + "$$$w$$$ ($$$1 \\le w \\le 100$$$)", []string{"8\n", "1\n"}, ""},
		{"parity", input + "$$$w$$$ ($$$1 \\le w \\le 100$$$), an even number", []string{"8\n"}, ""},
		{"a promise", input + "$$$w$$$ ($$$1 \\le w \\le 100$$$). It is guaranteed that an answer exists.", []string{"8\n"}, ""},
		{"another shape", input + "$$$n$$$ ($$$1 \\le n \\le 100$$$)", []string{"2\nab cd\n"}, ""},
	} {
		if got := Small(tc.statement, tc.samples); got != tc.want {
			t.Errorf("%s: %q, want %q", tc.name, got, tc.want)
		}
	}
}
