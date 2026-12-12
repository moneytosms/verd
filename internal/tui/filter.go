package tui

import (
	"fmt"
	"slices"
	"strconv"
	"strings"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/store"
)

// Filter narrows the Problems list. Zero value matches everything.
type Filter struct {
	MinRating, MaxRating int // 0 = unbounded
	Include, Exclude     []string
	AnyOf                []string // presets: at least one of these tags (prefix match)
	Unsolved             bool
	Status               string // "", "unsolved", "solved" or "attempted"
	Source               string // "" (any) or a source: "cf", "cses"
	Search               string
	SearchMode           string // "all" (default), "name", "tag" or "id"
}

// ParseFilter parses e.g. "800-1200 +dp -graphs unsolved". Tags match by prefix, `_` stands for a space
// ("+two_pointers"). Ranges: "800-1200", "800-", "-1200" (a leading dash followed by digits).
func ParseFilter(expr string) (Filter, error) {
	var f Filter
	for _, tok := range strings.Fields(expr) {
		if err := f.parseTok(tok); err != nil {
			return f, err
		}
	}
	return f, nil
}

// parseTok applies one token of a ParseFilter expression to f.
func (f *Filter) parseTok(tok string) error {
	switch {
	case tok == "unsolved" || tok == "u":
		f.Unsolved = true
	case strings.HasPrefix(tok, "src:"):
		return f.setSource(tok[4:])
	case strings.HasPrefix(tok, "+") && len(tok) > 1:
		f.Include = append(f.Include, tag(tok[1:]))
	case strings.HasPrefix(tok, "-") && len(tok) > 1 && !isDigit(tok[1]):
		f.Exclude = append(f.Exclude, tag(tok[1:]))
	case isDigit(tok[0]) || tok[0] == '-':
		return f.setRating(tok)
	default:
		return fmt.Errorf("unknown filter %q (use 800-1200, +tag, -tag, unsolved, src:cses)", tok)
	}
	return nil
}

func (f *Filter) setSource(src string) error {
	if !slices.Contains(cf.Sources, src) {
		return fmt.Errorf("unknown source %q (have %s)", src, strings.Join(cf.Sources, ", "))
	}
	f.Source = src
	return nil
}

func (f *Filter) setRating(tok string) error {
	lo, hi, ok := strings.Cut(tok, "-")
	if !ok { // single rating, e.g. "1200"
		hi = lo
	}
	var err error
	if f.MinRating, err = atoi(lo); err != nil {
		return fmt.Errorf("bad rating %q", tok)
	}
	if f.MaxRating, err = atoi(hi); err != nil {
		return fmt.Errorf("bad rating %q", tok)
	}
	if f.MaxRating != 0 && f.MinRating > f.MaxRating {
		return fmt.Errorf("empty rating range %q", tok)
	}
	return nil
}

func tag(s string) string { return strings.ToLower(strings.ReplaceAll(s, "_", " ")) }

func isDigit(b byte) bool { return b >= '0' && b <= '9' }

func atoi(s string) (int, error) {
	if s == "" {
		return 0, nil
	}
	return strconv.Atoi(s)
}

func hasTagPrefix(p cf.Problem, prefix string) bool {
	for _, t := range p.Tags {
		if strings.HasPrefix(t, prefix) {
			return true
		}
	}
	return false
}

// Match reports whether p passes every active criterion.
func (f Filter) Match(p cf.Problem, st store.Status) bool {
	_, ok := f.matchScore(p, st)
	return ok
}

func (f Filter) matchScore(p cf.Problem, st store.Status) (int, bool) {
	if !f.matchRating(p) || !f.matchSource(p) || !f.matchTags(p) || !f.matchStatus(st) {
		return 0, false
	}
	return f.Score(p)
}

func (f Filter) matchRating(p cf.Problem) bool {
	if f.MinRating <= 0 && f.MaxRating <= 0 {
		return true
	}
	return p.Rating != 0 && p.Rating >= f.MinRating && (f.MaxRating <= 0 || p.Rating <= f.MaxRating)
}

func (f Filter) matchSource(p cf.Problem) bool {
	return f.Source == "" || p.Source() == f.Source
}

func (f Filter) matchTags(p cf.Problem) bool {
	for _, t := range f.Include {
		if !hasTagPrefix(p, t) {
			return false
		}
	}
	if len(f.AnyOf) > 0 && !slices.ContainsFunc(f.AnyOf, func(t string) bool { return hasTagPrefix(p, t) }) {
		return false
	}
	for _, t := range f.Exclude {
		if hasTagPrefix(p, t) {
			return false
		}
	}
	return true
}

func (f Filter) matchStatus(st store.Status) bool {
	if f.Unsolved && st == store.StatusSolved {
		return false
	}
	switch f.Status {
	case "unsolved":
		return st != store.StatusSolved
	case "solved":
		return st == store.StatusSolved
	case "attempted":
		return st == store.StatusAttempted
	}
	return true
}

// Score is the fuzzy search score of p (0 with no search) and whether it matches the search.
func (f Filter) Score(p cf.Problem) (int, bool) {
	if strings.TrimSpace(f.Search) == "" {
		return 0, true
	}
	mode := f.SearchMode
	if mode == "" {
		mode = "all"
	}
	return searchScore(f.Search, mode, p)
}

// Expr renders the criteria back into ParseFilter syntax.
func (f Filter) Expr() string {
	var parts []string
	switch {
	case f.MinRating > 0 && f.MaxRating > 0:
		parts = append(parts, fmt.Sprintf("%d-%d", f.MinRating, f.MaxRating))
	case f.MinRating > 0:
		parts = append(parts, fmt.Sprintf("%d-", f.MinRating))
	case f.MaxRating > 0:
		parts = append(parts, fmt.Sprintf("-%d", f.MaxRating))
	}
	for _, t := range f.Include {
		parts = append(parts, "+"+strings.ReplaceAll(t, " ", "_"))
	}
	for _, t := range f.Exclude {
		parts = append(parts, "-"+strings.ReplaceAll(t, " ", "_"))
	}
	if f.Source != "" {
		parts = append(parts, "src:"+f.Source)
	}
	if f.Unsolved || f.Status == "unsolved" {
		parts = append(parts, "unsolved")
	}
	return strings.Join(parts, " ")
}

// Active reports whether any criterion besides the search is set.
func (f Filter) Active() bool { return f.Expr() != "" || f.Status != "" }
