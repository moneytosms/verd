// Package scrape parses Codeforces problem pages into statement, limits and Sample Tests.
package scrape

import (
	"bytes"
	"errors"
	"fmt"
	"regexp"
	"strings"

	"github.com/PuerkitoBio/goquery"
)

var ErrNoStatement = errors.New("no problem statement on page")

type Sample struct{ Input, Output string }

type Detail struct {
	Statement     string // raw HTML of .problem-statement
	TimeLimitMS   int
	MemoryLimitMB int
	Interactive   bool
	Hint          string // Comparison Mode hint: "float", "none" or ""
	Samples       []Sample
}

var (
	floatHint = regexp.MustCompile(`(?i)absolute or relative error|absolute error|relative error`)
	// "any of them" style Problems have many valid outputs; a plain compare would mislead.
	anyHint = regexp.MustCompile(`(?i)(print|output|find|report|return) any (one )?(of (them|these)|(possible |valid |correct |suitable |optimal )?(answer|solution|pair|sequence|permutation|array|string))|any (of (them|these)|valid \w+|correct \w+) (will be|is|are) accepted|(multiple|several|more than one) (valid |possible |correct |optimal |suitable |such )*(answers|solutions|ways|permutations|arrangements)`)
	// In the output section the instruction is about the answer, so less is enough. In the story
	// "chooses any element" or "any of these minutes" says nothing about it.
	anyOutput = regexp.MustCompile(`(?i)\b(print|output|find|report|return) any\b|if there (are|exist) (multiple|several)`)
	// Some statements never say it: an output that lists the choices you made has others as good.
	choices  = regexp.MustCompile(`(?i)\b(numbers|integers|indices|positions|elements|lines)\b[^.]{0,80}\b(chosen|chose|erased|swapped|swapping|in each operation|for the (\w+ ){1,3}operation|describ\w+ (the|an|each|your) (\w+ )?(operation|move))\b`)
	limitNum = regexp.MustCompile(`[0-9]+(?:\.[0-9]+)?|\.[0-9]+`)
)

// Parse extracts a Detail from a problem page.
func Parse(page []byte) (*Detail, error) {
	doc, err := goquery.NewDocumentFromReader(bytes.NewReader(page))
	if err != nil {
		return nil, err
	}
	st := doc.Find(".problem-statement").First()
	if st.Length() == 0 {
		return nil, ErrNoStatement
	}
	html, err := goquery.OuterHtml(st)
	if err != nil {
		return nil, err
	}
	d := &Detail{Statement: html}

	d.TimeLimitMS = limit(st, ".time-limit")
	d.MemoryLimitMB = limit(st, ".memory-limit")

	prose := st.Clone()
	prose.Find(".header,.sample-tests,.sample-test,script,style").Remove()
	text := strings.Join(strings.Fields(prose.Text()), " ")
	d.Interactive = strings.Contains(strings.ToLower(text), "interactive problem") || st.Find(".section-title").FilterFunction(func(_ int, s *goquery.Selection) bool {
		return strings.EqualFold(strings.TrimSpace(s.Text()), "Interaction")
	}).Length() > 0
	switch {
	case d.Interactive: // never run locally, so no Comparison Mode hint
	case floatHint.MatchString(text):
		d.Hint = "float"
	case anyAnswer(prose, text):
		d.Hint = "none"
	}

	var ins, outs []string
	st.Find(".sample-test .input pre").Each(func(_ int, s *goquery.Selection) { ins = append(ins, preText(s)) })
	st.Find(".sample-test .output pre").Each(func(_ int, s *goquery.Selection) { outs = append(outs, preText(s)) })
	if len(ins) != len(outs) {
		return nil, fmt.Errorf("sample mismatch: %d inputs, %d outputs", len(ins), len(outs))
	}
	for i := range ins {
		d.Samples = append(d.Samples, Sample{ins[i], outs[i]})
	}
	return d, nil
}

// limit normalizes nested header values to milliseconds or megabytes.
func limit(st *goquery.Selection, sel string) int {
	node := st.Find(sel).First().Clone()
	node.Find(".property-title").Remove()
	text := strings.ToLower(strings.ReplaceAll(node.Text(), ",", "."))
	num := limitNum.FindString(text)
	if num == "" {
		return 0
	}
	var v float64
	fmt.Sscanf(num, "%g", &v)
	_, unit, _ := strings.Cut(text, num)
	unit = strings.TrimSpace(unit)
	if sel == ".time-limit" {
		if strings.HasPrefix(unit, "ms") || strings.HasPrefix(unit, "millisecond") {
			return int(v)
		}
		return int(v * 1000)
	}
	switch {
	case strings.HasPrefix(unit, "g"):
		return int(v * 1024)
	case strings.HasPrefix(unit, "k"):
		return int(v / 1024)
	}
	return int(v)
}

// preText handles both sample formats: per-line <div>s (new) and <br>-separated text (old).
func preText(pre *goquery.Selection) string {
	var s string
	c := pre.Clone()
	c.Find("br").ReplaceWithHtml("\n")
	if lines := c.Find(".test-example-line"); lines.Length() > 0 {
		var parts []string
		lines.Each(func(_ int, l *goquery.Selection) { parts = append(parts, strings.TrimSuffix(l.Text(), "\n")) })
		s = strings.Join(parts, "\n")
	} else {
		s = c.Text()
	}
	s = strings.ReplaceAll(s, "\r", "")
	return strings.Trim(s, "\n") + "\n"
}

// anyAnswer reports whether the problem accepts more than one answer.
func anyAnswer(st *goquery.Selection, text string) bool {
	output := strings.Join(strings.Fields(st.Find(".output-specification").Text()), " ")
	return anyHint.MatchString(text) || anyOutput.MatchString(output) || choices.MatchString(output)
}

// DefaultMode is the Comparison Mode to start with: the parsed hint, else tokens.
func (d *Detail) DefaultMode() string {
	if d.Hint == "float" {
		return d.Hint
	}
	// Read again rather than trusted: a problem saved by an older verd may carry a hint from the
	// story ("for any of these minutes"), or, from CSES, none where any answer will do.
	if d.Statement != "" {
		if doc, err := goquery.NewDocumentFromReader(strings.NewReader(d.Statement)); err == nil {
			if anyAnswer(doc.Selection, strings.Join(strings.Fields(doc.Text()), " ")) {
				return "none"
			}
			return "tokens"
		}
	}
	if d.Hint != "" {
		return d.Hint
	}
	return "tokens"
}
