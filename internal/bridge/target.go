package bridge

import (
	"errors"
	"net/url"
	"regexp"
	"strconv"

	"github.com/moneytosms/verd/internal/cf"
)

var problemPath = regexp.MustCompile(`^/(?:problemset/problem/([1-9][0-9]{0,8})/([A-Z][A-Z0-9]{0,7})|(contest|gym)/([1-9][0-9]{0,8})/problem/([A-Z][A-Z0-9]{0,7}))/?$`)
var taskPath = regexp.MustCompile(`^/problemset/task/([1-9][0-9]{0,8})/?$`)

// ParseURL extracts a problem identifier, never an arbitrary URL to fetch.
func ParseURL(raw string) (cf.Problem, error) {
	bad := errors.New("expected a Codeforces or CSES HTTPS problem URL")
	u, err := url.Parse(raw)
	if err != nil || u.User != nil || u.Scheme != "https" || u.RawPath != "" {
		return cf.Problem{}, bad
	}
	q := request{}
	switch u.Host {
	case "codeforces.com":
		m := problemPath.FindStringSubmatch(u.Path)
		if m == nil {
			return cf.Problem{}, bad
		}
		q.Source = "cf"
		q.Route = m[3]
		if q.Route != "" {
			m[1], m[2] = m[4], m[5]
		}
		q.Contest, _ = strconv.Atoi(m[1])
		q.Index = m[2]
	case "cses.fi":
		m := taskPath.FindStringSubmatch(u.Path)
		if m == nil {
			return cf.Problem{}, bad
		}
		q.Source, q.Index = "cses", "cses"
		q.Contest, _ = strconv.Atoi(m[1])
	default:
		return cf.Problem{}, bad
	}
	p, ok := q.problem()
	if !ok {
		return cf.Problem{}, bad
	}
	return p, nil
}
