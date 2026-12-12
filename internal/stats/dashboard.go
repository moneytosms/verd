package stats

import (
	"context"
	"fmt"
	"regexp"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/store"
)

// Dashboard is a local, cross-source snapshot. Never treat global solved
// counts from the catalog, a local Sample Test or the lesson as a solve.
type Dashboard struct {
	Total      int       `json:"total"`
	Codeforces int       `json:"codeforces"`
	CSES       int       `json:"cses"`
	Handle     string    `json:"handle"`
	Ratings    []Bucket  `json:"ratings"`
	Problems   []Example `json:"problems"`
}
type Example struct {
	ID     string `json:"id"`
	Source string `json:"source"`
	Name   string `json:"name"`
	URL    string `json:"url"`
}
type Bucket struct {
	Label string `json:"label"`
	Count int    `json:"count"`
}

var validIndex = regexp.MustCompile(`^[A-Z][A-Z0-9]{0,7}$`)

func Snapshot(ctx context.Context, s *store.Store, handle string) (Dashboard, error) {
	solved, err := s.SolvedProblems(ctx)
	if err != nil {
		return Dashboard{}, err
	}
	d := Dashboard{Handle: handle, Problems: []Example{}, Ratings: []Bucket{{"<1200", 0}, {"1200–1599", 0}, {"1600–1999", 0}, {"2000+", 0}, {"Unrated", 0}}}
	var cfLinks, csesLinks []Example
	for _, p := range solved {
		if p.Source() == cf.SourceCSES {
			d.CSES++
			if len(csesLinks) < 6 {
				csesLinks = append(csesLinks, Example{fmt.Sprintf("cses:%d", p.ContestID), p.Source(), p.Name, p.URL()})
			}
			continue
		}
		if !validIndex.MatchString(p.Index) {
			continue
		}
		d.Codeforces++
		i := 0
		switch {
		case p.Rating <= 0:
			i = 4
		case p.Rating >= 2000:
			i = 3
		case p.Rating >= 1600:
			i = 2
		case p.Rating >= 1200:
			i = 1
		}
		d.Ratings[i].Count++
		if len(cfLinks) < 6 {
			cfLinks = append(cfLinks, Example{p.Code(), p.Source(), p.Name, p.URL()})
		}
	}
	d.Total = d.Codeforces + d.CSES
	// Interleave so an active source never crowds out the other.
	for i := 0; i < max(len(cfLinks), len(csesLinks)); i++ {
		for _, examples := range [][]Example{cfLinks, csesLinks} {
			if i < len(examples) && len(d.Problems) < 6 {
				d.Problems = append(d.Problems, examples[i])
			}
		}
	}
	return d, nil
}
