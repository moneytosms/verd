// Package big makes one input as large as a problem allows, to see whether a solution is fast
// enough. It learns the shape from the samples and the limits from the statement, and gives up
// whenever either is unclear: a wrong guess would blame a good solution.
package big

import (
	"html"
	"math"
	"math/rand/v2"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

// Input is a made-up test. N is the size that was pushed to its limit.
type Input struct {
	Text string
	Name string
	N    int
	// Also is the second number that was pushed along, as "x = 100000".
	Also string
}

const (
	small  = 5000    // below this nearly anything is fast enough
	values = 1500000 // most numbers in one input
)

type limit struct {
	name   string
	many   bool // a_i rather than n
	lo, hi int
	top    bool // hi is a number, not another name
}

var (
	supRE   = regexp.MustCompile(`(?i)<sup[^>]*>(.*?)</sup>`)
	subRE   = regexp.MustCompile(`(?i)<sub[^>]*>(.*?)</sub>`)
	blockRE = regexp.MustCompile(`(?i)</(?:li|p|div)>`)
	tagRE   = regexp.MustCompile(`<[^>]*>`)
	drop    = regexp.MustCompile(`[\s\x{2009}\x{202f}\x{00a0}{}$]+|\\,|\\;|\\!|\\ `)
	latex   = strings.NewReplacer(`\leq`, "≤", `\le`, "≤", "<=", "≤", `\cdot`, "·", `\times`, "·", "⋅", "·", "∙", "·", "×", "·", "−", "-", "–", "-")
	power   = strings.NewReplacer("⁰", "^0", "¹", "^1", "²", "^2", "³", "^3", "⁴", "^4", "⁵", "^5", "⁶", "^6", "⁷", "^7", "⁸", "^8", "⁹", "^9")
	limitRE = regexp.MustCompile(`(-?(?:\d+·)?(?:10\^\d+|\d+))≤([A-Za-z][A-Za-z0-9_,]*)((?:≤|<)[A-Za-z][A-Za-z0-9_,]*)*(?:≤((?:\d+·)?10\^\d+|\d+)|≤([A-Za-z]))?`)
	numRE   = regexp.MustCompile(`^(-?)(?:(\d+)·)?(?:10\^(\d+)|(\d+))$`)
	casesRE = regexp.MustCompile(`(?i)(number of|multiple) (independent )?(test ?cases|tests\b|queries)`)
)

var promiseRE = regexp.MustCompile(`(?i)guarantee[^.]*`)

func number(s string) int {
	m := numRE.FindStringSubmatch(s)
	if m == nil {
		return 0
	}
	n := 1.0
	if m[2] != "" {
		n, _ = strconv.ParseFloat(m[2], 64)
	}
	if m[3] != "" {
		e, _ := strconv.Atoi(m[3])
		n *= math.Pow10(e)
	} else {
		n, _ = strconv.ParseFloat(m[4], 64)
	}
	if n > 1e18 {
		n = 1e18
	}
	if m[1] != "" {
		n = -n
	}
	return int(n)
}

// limits lists what the statement promises about each name, in the order it introduces them.
func limits(statement string) []limit {
	// Names in the story come and go; the input section introduces the ones that matter.
	if i := strings.Index(statement, "input-specification"); i >= 0 {
		statement = statement[i:]
	}
	// Limits in separate bullets are separate, though nothing but the markup says so.
	statement = blockRE.ReplaceAllString(statement, ";")
	s := supRE.ReplaceAllString(statement, "^$1")
	s = subRE.ReplaceAllString(s, "_$1")
	s = html.UnescapeString(tagRE.ReplaceAllString(s, " "))
	s = latex.Replace(power.Replace(drop.ReplaceAllString(latex.Replace(s), "")))
	var out []limit
	for _, m := range limitRE.FindAllStringSubmatch(s, -1) {
		chain := strings.TrimPrefix(m[0], m[1]+"≤")
		if m[4] != "" {
			chain = strings.TrimSuffix(chain, "≤"+m[4])
		}
		if m[5] != "" {
			chain = strings.TrimSuffix(chain, "≤"+m[5])
		}
		for _, part := range strings.FieldsFunc(chain, func(r rune) bool { return r == '≤' || r == '<' || r == ',' }) {
			name, sub, many := strings.Cut(part, "_")
			if len(name) == 2 && name[1] == 'i' {
				name, many = name[:1], true
			}
			if _, err := strconv.Atoi(sub); err == nil && many {
				many = false
				name = part
			}
			if len(name) != 1 && !strings.Contains(name, "_") {
				continue
			}
			l := limit{name: name, many: many, lo: number(m[1]), hi: number(m[4]), top: m[4] != ""}
			if i := slices.IndexFunc(out, func(o limit) bool { return o.name == name && o.many == many }); i < 0 {
				out = append(out, l)
			}
		}
	}
	return out
}

// Lows lists the smallest value allowed for each single number, in the order the input section
// introduces them. ok is false when there are not exactly want of them.
func Lows(statement string, want int, tests bool) (lows []int, ok bool) {
	for i, l := range limits(statement) {
		if l.many || tests && i == 0 {
			continue
		}
		lows = append(lows, l.lo)
	}
	return lows, len(lows) == want
}

type row struct {
	kind  byte // 'a' a line of numbers, 's' a word, 'r' a block of equal rows
	count int  // the header column that says how long it is
	minus int  // 1 when it is one shorter, as the edges of a tree
	wide  int  // columns in a block
	seen  [][]int
	text  string
}

func ints(line string) []int {
	var out []int
	for _, f := range strings.Fields(line) {
		n, err := strconv.Atoi(f)
		if err != nil {
			return nil
		}
		out = append(out, n)
	}
	return out
}

// shape reads the lines after a header as arrays, words and at most one block of rows.
func shape(head []int, body []string) []row {
	var rows []row
	for i := 0; i < len(body); {
		v := ints(body[i])
		at := -1
		if v != nil {
			at = slices.Index(head, len(v))
		} else if f := strings.Fields(body[i]); len(f) == 1 {
			if at = slices.Index(head, len(f[0])); at < 0 {
				return nil
			}
			rows = append(rows, row{kind: 's', count: at, text: f[0]})
			i++
			continue
		}
		// What is left may be a block: as many lines as a header number, all as wide.
		left := len(body) - i
		for minus := 0; minus < 2 && left > 1 && v != nil && len(v) <= 3; minus++ {
			c := slices.Index(head, left+minus)
			if c < 0 || minus == 1 && c != 0 {
				continue
			}
			r := row{kind: 'r', count: c, minus: minus, wide: len(v)}
			for _, l := range body[i:] {
				w := ints(l)
				if len(w) != len(v) {
					return nil
				}
				r.seen = append(r.seen, w)
			}
			return append(rows, r)
		}
		if at < 0 {
			return nil
		}
		rows = append(rows, row{kind: 'a', count: at, seen: [][]int{v}})
		i++
	}
	return rows
}

func same(a, b []row) bool {
	return slices.EqualFunc(a, b, func(x, y row) bool {
		return x.kind == y.kind && x.count == y.count && x.minus == y.minus && x.wide == y.wide
	})
}

func every(seen [][]int, ok func([]int) bool) bool {
	for _, v := range seen {
		if !ok(v) {
			return false
		}
	}
	return true
}

func distinct(v []int) bool {
	s := slices.Sorted(slices.Values(v))
	return len(slices.Compact(s)) == len(v)
}

var distinctRE = regexp.MustCompile(`(?i)distinct|different|permutation|unique`)

// Make returns the largest inputs it can be sure about, for a statement in HTML and its sample
// inputs: random values, then all as high and all as low as they go, where a loop that
// usually stops early runs to its end.
func Make(statement string, samples []string) []Input {
	var out []Input
	for v := range 3 {
		if v > 0 && distinctRE.MatchString(statement) {
			break
		}
		in, ok := build(statement, samples, v)
		if !ok {
			break
		}
		if v == 0 || in.Text != out[len(out)-1].Text {
			out = append(out, in)
		}
	}
	return out
}

// smallest is the build variant that goes the other way.
const smallest = -1

// Promises about numbers that the lowest one allowed may break.
var parityRE = regexp.MustCompile(`(?i)\b(even|odd|divisible|multiple of|power of|prime)\b`)

// Small returns the smallest input the statement allows, or "" when it cannot be sure. Off by one
// and "nothing left" mistakes pass the samples and stop here.
func Small(statement string, samples []string) string {
	section := statement
	if i := strings.Index(section, "input-specification"); i >= 0 {
		section = section[i:]
		if j := strings.Index(section, "output-specification"); j >= 0 {
			section = section[:j]
		}
	}
	if len(samples) == 0 || parityRE.MatchString(tagRE.ReplaceAllString(section, " ")) {
		return ""
	}
	text := ""
	if in, ok := build(statement, samples, smallest); ok {
		text = in.Text
	} else {
		text = numbers(statement, samples)
	}
	for _, s := range samples {
		if strings.Join(strings.Fields(s), " ") == strings.Join(strings.Fields(text), " ") {
			return ""
		}
	}
	return text
}

// numbers is Small for a few numbers on one line, on their own or once for each test.
func numbers(statement string, samples []string) string {
	for _, m := range promiseRE.FindAllString(tagRE.ReplaceAllString(statement, " "), -1) {
		if !strings.Contains(m, "sum") {
			return ""
		}
	}
	multi := casesRE.MatchString(tagRE.ReplaceAllString(statement, " "))
	var single []limit
	for i, l := range limits(statement) {
		if l.many {
			return ""
		}
		if !multi || i > 0 {
			single = append(single, l)
		}
	}
	for _, s := range samples {
		lines := strings.Split(strings.TrimSpace(s), "\n")
		if multi {
			t := ints(lines[0])
			if len(t) != 1 || t[0] != len(lines)-1 {
				return ""
			}
			lines = lines[1:]
		} else if len(lines) != 1 {
			return ""
		}
		for _, line := range lines {
			v := ints(line)
			if len(v) == 0 || len(v) != len(single) || len(v) > 4 {
				return ""
			}
			for i, x := range v {
				if x < single[i].lo || single[i].top && x > single[i].hi {
					return ""
				}
			}
		}
	}
	words := make([]string, len(single))
	for i, l := range single {
		words[i] = strconv.Itoa(l.low())
	}
	text := strings.Join(words, " ") + "\n"
	if multi {
		text = "1\n" + text
	}
	return text
}

// low is the smallest size, or zero where the numbers go below it.
func (l limit) low() int {
	if l.lo < 0 && (!l.top || l.hi >= 0) {
		return 0
	}
	return l.lo
}

// queries reads cases that end in their own number of rows: "n", an array, "q", then q rows.
// It returns each case without that tail, and the tails.
func queries(lines []string, t int) (body []string, tails [][][]int) {
	for range t {
		if len(lines) < 4 {
			return nil, nil
		}
		head, q := ints(lines[0]), ints(lines[2])
		if len(head) == 0 || len(q) != 1 || q[0] < 1 || len(lines) < 3+q[0] || len(ints(lines[1])) != head[0] {
			return nil, nil
		}
		var tail [][]int
		for _, l := range lines[3 : 3+q[0]] {
			v := ints(l)
			if len(v) != 2 {
				return nil, nil
			}
			tail = append(tail, v)
		}
		body, tails, lines = append(body, lines[0], lines[1]), append(tails, tail), lines[3+q[0]:]
	}
	if len(lines) > 0 {
		return nil, nil
	}
	return body, tails
}

func build(statement string, samples []string, variant int) (Input, bool) {
	var none Input
	// A promise the samples cannot teach, such as "an answer exists".
	for _, m := range promiseRE.FindAllString(tagRE.ReplaceAllString(statement, " "), -1) {
		if !strings.Contains(m, "sum") {
			return none, false
		}
	}
	all := limits(statement)
	var single, many []limit
	for _, l := range all {
		if l.many {
			many = append(many, l)
		} else {
			single = append(single, l)
		}
	}
	multi := casesRE.MatchString(tagRE.ReplaceAllString(statement, " "))
	var heads [][]int
	var rows []row
	var tails [][][]int
	for i, sample := range samples {
		lines := strings.Split(strings.TrimSpace(sample), "\n")
		body := lines
		t := 1
		var tail [][][]int
		if first := ints(lines[0]); !multi {
			body, tail = queries(lines, 1)
		} else if len(first) == 1 && first[0] > 0 && first[0] < len(lines) {
			body, tail = queries(lines[1:], first[0])
			t = first[0]
		}
		if i > 0 && (tail == nil) != (tails == nil) {
			return none, false
		}
		tails = append(tails, tail...)
		if tail != nil {
			goto cases
		}
		body, t = lines, 1
		if first := ints(lines[0]); multi && len(first) == 1 && len(lines) > first[0] && first[0] > 0 && (len(lines)-1)%first[0] == 0 {
			t, body = first[0], lines[1:]
		} else if multi {
			return none, false
		}
	cases:
		each := len(body) / t
		if each < 2 {
			return none, false
		}
		for c := range t {
			part := body[c*each : (c+1)*each]
			head := ints(part[0])
			if len(head) == 0 || len(head) > 4 {
				return none, false
			}
			got := shape(head, part[1:])
			if got == nil {
				return none, false
			}
			if rows == nil {
				rows = got
			} else if len(head) != len(heads[0]) {
				return none, false
			} else if !same(rows, got) {
				// Two header numbers may be equal in one case and not in another.
				if len(slices.Compact(slices.Sorted(slices.Values(head)))) == len(head) {
					if len(slices.Compact(slices.Sorted(slices.Values(heads[0])))) == len(head) {
						return none, false
					}
					for i := range got {
						if i >= len(rows) || got[i].kind != rows[i].kind {
							return none, false
						}
						got[i].seen = append(got[i].seen, rows[i].seen...)
						got[i].text += rows[i].text
					}
					rows = got
				} else {
					for i := range got {
						if i >= len(rows) || got[i].kind != rows[i].kind {
							return none, false
						}
						rows[i].seen = append(rows[i].seen, got[i].seen...)
						rows[i].text += got[i].text
					}
				}
			} else {
				for i := range got {
					rows[i].seen = append(rows[i].seen, got[i].seen...)
					rows[i].text += got[i].text
				}
			}
			heads = append(heads, head)
		}
	}
	if len(heads) == 0 || len(rows) == 0 {
		return none, false
	}
	if multi && len(single) > 0 && single[0].name == "t" {
		single = single[1:]
	}
	if len(single) < len(heads[0]) {
		return none, false
	}
	size := rows[0].count
	ask := 0
	if tails != nil {
		if i := slices.IndexFunc(single, func(l limit) bool { return l.top && (l.name == "q" || l.name == "m") }); i >= len(heads[0]) {
			ask = min(single[i].hi, values/4)
			if variant == smallest {
				ask = max(1, single[i].low())
			}
		} else {
			return none, false
		}
	}
	names := single[:len(heads[0])]
	for c, l := range names {
		for _, h := range heads {
			if h[c] < l.lo || l.top && h[c] > l.hi {
				return none, false
			}
		}
	}
	if variant != smallest && !names[size].top {
		return none, false
	}
	// A knapsack: neither the books nor the money is much, but the two together are.
	pair := false
	if variant != smallest && names[size].hi < small {
		work := float64(names[size].hi)
		for c, l := range names {
			if c != size && l.top && !slices.ContainsFunc(rows, func(r row) bool { return r.count == c }) {
				work *= float64(l.hi)
			}
		}
		if pair = work >= 1e7 && len(names) == 2 && names[size].hi >= 50 && work < 1e10; !pair {
			return none, false
		}
	}
	n := min(names[size].hi, values/len(rows))
	sample := slices.MaxFunc(heads, func(a, b []int) int { return a[size] - b[size] })
	head := make([]int, len(names))
	for c, l := range names {
		counts := slices.ContainsFunc(rows, func(r row) bool { return r.count == c })
		switch {
		case c == size:
			head[c] = n
		case counts && l.top:
			head[c] = min(l.hi, values/len(rows))
		case pair:
			head[c] = l.hi
		default: // as large, for this size, as it was in the sample
			head[c] = int(float64(sample[c]) / float64(max(1, sample[size])) * float64(n))
			if l.top {
				head[c] = min(head[c], l.hi)
			}
			head[c] = max(head[c], l.lo)
		}
	}
	if variant == smallest {
		for c, l := range names {
			head[c] = l.low()
		}
		if n = head[size]; n < 1 || head[0] < 1 {
			return none, false
		}
	}
	rnd := rand.New(rand.NewPCG(1, 2))
	var b strings.Builder
	line := func(v []int) {
		for i, x := range v {
			if i > 0 {
				b.WriteByte(' ')
			}
			b.WriteString(strconv.Itoa(x))
		}
		b.WriteByte('\n')
	}
	if multi {
		b.WriteString("1\n")
	}
	line(head)
	array := 0
	for _, r := range rows {
		k := head[r.count] - r.minus
		switch r.kind {
		case 's':
			for range k {
				b.WriteByte(r.text[rnd.IntN(len(r.text))])
			}
			b.WriteByte('\n')
		case 'a':
			within := every(r.seen, func(v []int) bool { return slices.Min(v) >= 1 && slices.Max(v) <= len(v) })
			var l limit
			if array < len(many) {
				l = many[array]
			}
			array++
			// In a short sample values differ by chance; with this few to choose from they cannot.
			unique := every(r.seen, distinct) && (within || !l.top || l.hi-l.lo+1 > k)
			v := make([]int, max(0, k))
			switch {
			case within && unique: // a permutation
				for i, x := range rnd.Perm(k) {
					v[i] = x + 1
				}
			case variant == smallest:
				if l.name == "" || unique && k > 1 {
					return none, false
				}
				for i := range v {
					v[i] = l.low()
				}
			case l.top && l.hi > l.lo && (!unique || l.hi-l.lo > 4*k):
				if variant > 0 {
					for i := range v {
						v[i] = []int{l.hi, l.lo}[variant-1]
					}
					break
				}
				used := map[int]bool{}
				for i := range v {
					v[i] = l.lo + rnd.IntN(l.hi-l.lo+1)
					for unique && used[v[i]] {
						v[i] = l.lo + rnd.IntN(l.hi-l.lo+1)
					}
					used[v[i]] = unique
				}
			case within:
				for i := range v {
					v[i] = 1 + rnd.IntN(k)
				}
			default:
				return none, false
			}
			if every(r.seen, slices.IsSorted[[]int]) {
				slices.Sort(v)
			}
			line(v)
		case 'r':
			// Only rows of positions are safe to invent: ranges, and the edges of a tree or graph.
			for _, w := range r.seen {
				for _, x := range w[:min(2, len(w))] {
					if x < 1 || x > slices.MaxFunc(heads, func(a, b []int) int { return a[size] - b[size] })[0] {
						return none, false
					}
				}
			}
			if r.wide != 2 {
				return none, false
			}
			ordered := every(r.seen, slices.IsSorted[[]int])
			for i := range k {
				x, y := 1+rnd.IntN(head[0]), 1+rnd.IntN(head[0])
				if r.minus == 1 {
					x, y = i+2, 1+rnd.IntN(i+1)
					if ordered {
						x, y = y, x
					}
				} else if ordered && x > y {
					x, y = y, x
				}
				line([]int{x, y})
			}
		}
	}
	if ask > 0 {
		b.WriteString(strconv.Itoa(ask) + "\n")
		// A column is positions, unless a sample goes past n there; then stay within what was seen.
		place, most, ordered := [2]bool{true, true}, [2]int{1, 1}, true
		for c, tail := range tails {
			for _, v := range tail {
				if v[0] < 1 || v[1] < 1 {
					return none, false
				}
				ordered = ordered && v[0] <= v[1]
				for i := range 2 {
					place[i] = place[i] && v[i] <= heads[c][0]
					most[i] = max(most[i], v[i])
				}
			}
		}
		for range ask {
			var v [2]int
			for i := range 2 {
				v[i] = 1 + rnd.IntN(most[i])
				if place[i] {
					v[i] = 1 + rnd.IntN(n)
				}
			}
			if ordered && place[0] && place[1] && v[0] > v[1] {
				v[0], v[1] = v[1], v[0]
			}
			line(v[:])
		}
	}
	also := ""
	if pair {
		also = names[1-size].name + " = " + strconv.Itoa(names[1-size].hi)
	}
	return Input{b.String(), names[size].name, n, also}, true
}
