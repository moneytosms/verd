// Package bridge is Verd's opt-in, in-process browser companion. It runs inside the
// TUI or Desktop, and for the length of one `verd submit` or `verd pair` when neither
// is open. Its only operations are ping, open, a one-shot handoff of a Solution and, for a
// judge without a feed, one verdict for it.
package bridge

import (
	"bytes"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"sync"
	"time"

	"github.com/moneytosms/verd/internal/cf"
)

type pairing struct {
	Key    string `json:"key"`
	Origin string `json:"origin"`
}

type pending struct {
	Contest  int    `json:"contest"`
	Index    string `json:"index"`
	Compiler int    `json:"compiler"`
	Ext      string `json:"ext,omitempty"` // CSES has no compiler IDs
	Source   string `json:"source"`
	Auto     bool   `json:"auto"` // the user asked Verd to press Submit as well
	expires  time.Time
	taken    chan struct{}
	verdict  func(string)
}

// Server is shared with the TUI's submitter; no request handles credentials.
type Server struct {
	server                      *http.Server
	addr, file, version, handle string
	open                        func(cf.Problem) error
	desktop                     bool
	now                         func() time.Time
	started                     int64
	mu                          sync.Mutex
	pair                        pairing
	seen                        map[string]int64
	next                        *pending
	judging                     *pending // taken, and its judge has no feed: the browser may report once
	timer                       *time.Timer
}

var originPattern = regexp.MustCompile(`^(chrome-extension://[a-p]{32}|moz-extension://[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$`)
var indexPattern = regexp.MustCompile(`^[A-Z][A-Z0-9]{0,7}$`)
var verdictPattern = regexp.MustCompile(`^[A-Z][A-Z ]{0,39}$`)
var noncePattern = regexp.MustCompile(`^[a-f0-9]{32}$`)

func newServer(port int, dir, version, handle string, open func(cf.Problem) error) (*Server, error) {
	return newClient(port, dir, version, handle, open, false)
}

// DesktopPort reserves the adjacent port for Desktop without expanding the
// configured port range. A zero base disables both endpoints.
func DesktopPort(base int) int {
	switch {
	case base < 1024 || base > 65535:
		return 0
	case base == 65535:
		return 65534
	default:
		return base + 1
	}
}

func newClient(port int, dir, version, handle string, open func(cf.Problem) error, desktop bool) (*Server, error) {
	if port < 1024 || port > 65535 {
		return nil, errors.New("extension_port must be 1024-65535")
	}
	s := &Server{addr: "127.0.0.1:" + strconv.Itoa(port), file: filepath.Join(dir, "browser-pairing.json"), version: version, handle: handle, open: open, now: time.Now, seen: make(map[string]int64), started: time.Now().UnixMilli()}
	if desktop {
		s.desktop = true
		s.file = filepath.Join(dir, "desktop-browser-pairing.json")
		s.addr = "127.0.0.1:" + strconv.Itoa(DesktopPort(port))
	}
	b, err := os.ReadFile(s.file)
	if err == nil {
		info, e := os.Lstat(s.file)
		if e != nil || !info.Mode().IsRegular() || info.Mode().Perm()&0077 != 0 || json.Unmarshal(b, &s.pair) != nil {
			return nil, errors.New("invalid browser pairing file or permissions")
		}
		raw, e := base64.RawURLEncoding.DecodeString(s.pair.Key)
		if e != nil || len(raw) != 32 || (s.pair.Origin != "" && !originPattern.MatchString(s.pair.Origin)) {
			return nil, errors.New("invalid browser pairing")
		}
	} else if !errors.Is(err, os.ErrNotExist) {
		return nil, err
	}
	return s, nil
}

// Listen binds a literal IPv4 loopback address. If binding fails the TUI still runs.
func Listen(port int, dir, version, handle string, open func(cf.Problem) error) (*Server, error) {
	return listen(port, dir, version, handle, open, false)
}

// ListenDesktop uses a separate key and port. Only the running desktop app
// should call this, with the configured base port (not the adjacent port).
func ListenDesktop(port int, dir, version, handle string, open func(cf.Problem) error) (*Server, error) {
	return listen(port, dir, version, handle, open, true)
}

func listen(port int, dir, version, handle string, open func(cf.Problem) error, desktop bool) (*Server, error) {
	s, err := newClient(port, dir, version, handle, open, desktop)
	if err != nil {
		return nil, err
	}
	ln, err := net.Listen("tcp4", s.addr)
	if err != nil {
		return nil, err
	}
	s.server = &http.Server{Handler: s, ReadHeaderTimeout: 3 * time.Second, ReadTimeout: 5 * time.Second, WriteTimeout: 6 * time.Second, IdleTimeout: 10 * time.Second, MaxHeaderBytes: 8192}
	go s.server.Serve(ln)
	return s, nil
}

func (s *Server) Close() error {
	s.mu.Lock()
	s.clearLocked()
	s.mu.Unlock()
	return s.server.Close()
}

func (s *Server) save(p pairing) error {
	if err := os.MkdirAll(filepath.Dir(s.file), 0700); err != nil {
		return err
	}
	f, err := os.CreateTemp(filepath.Dir(s.file), ".pair-*")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	err = json.NewEncoder(f).Encode(p)
	if e := f.Close(); err == nil {
		err = e
	}
	if err != nil {
		return err
	}
	if err = os.Rename(f.Name(), s.file); err != nil {
		return err
	}
	s.pair = p
	return nil
}

// Pair rotates the secret. The first signed request pins one exact extension origin.
func (s *Server) Pair() (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	key := base64.RawURLEncoding.EncodeToString(secureBytes())
	if err := s.save(pairing{Key: key}); err != nil {
		return "", err
	}
	s.clearLocked()
	return key, nil
}
func secureBytes() []byte { b := make([]byte, 32); rand.Read(b); return b }

func (s *Server) clearLocked() {
	if s.timer != nil {
		s.timer.Stop()
		s.timer = nil
	}
	s.next, s.judging = nil, nil
}

// Paired reports whether a browser has completed pairing.
func (s *Server) Paired() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.pair.Origin != ""
}

// Handoff is one Solution the user has asked to submit.
type Handoff struct {
	Problem  cf.Problem
	Compiler int    // Codeforces programTypeId
	Ext      string // file extension, which is how a CSES language is chosen
	Source   []byte
	Auto     bool // the companion may press Submit, not only fill the form
	// Verdict is told once what the judge's result page says, such as "ACCEPTED". Only the
	// browser can read CSES's; Codeforces has a public feed, so it is never asked.
	Verdict func(string)
}

// Offer only runs on an explicit submit. A later handoff replaces the earlier
// one; an unpaired bridge retains nothing. The channel closes when the browser
// takes the Solution; nil means nothing was offered.
func (s *Server) Offer(h Handoff) <-chan struct{} {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.clearLocked()
	p := h.Problem
	known := h.Compiler > 0 && indexPattern.MatchString(p.Index)
	if p.Source() == cf.SourceCSES {
		known = h.Auto && h.Ext != "" // no manual fill there
	}
	if s.pair.Origin == "" || !known || len(h.Source) == 0 || len(h.Source) > 1<<20 {
		return nil
	}
	n := &pending{Contest: p.ContestID, Index: p.Index, Compiler: h.Compiler, Ext: h.Ext, Source: string(h.Source), Auto: h.Auto,
		expires: s.now().Add(2 * time.Minute), taken: make(chan struct{}), verdict: h.Verdict}
	s.next = n
	s.timer = time.AfterFunc(2*time.Minute, func() {
		s.mu.Lock()
		defer s.mu.Unlock()
		if s.next == n {
			s.clearLocked()
		}
	})
	return n.taken
}

// sign over the raw body and exact destination; the pairing key is never sent
// over HTTP. Reject a replay, including a captured request from a previous run.
func (s *Server) authorize(r *http.Request, body []byte) string {
	origin := r.Header.Get("Origin")
	if len(r.Header.Values("Origin")) != 1 || !originPattern.MatchString(origin) || r.Host != s.addr || r.URL.RawQuery != "" || r.URL.RawPath != "" || r.URL.IsAbs() {
		return ""
	}
	ts, nonce := r.Header.Get("X-Verd-Time"), r.Header.Get("X-Verd-Nonce")
	at, err := strconv.ParseInt(ts, 10, 64)
	now := s.now().UnixMilli()
	if err != nil || at < s.started || at < now-30000 || at > now+2000 || !noncePattern.MatchString(nonce) {
		return ""
	}
	sig, err := hex.DecodeString(r.Header.Get("X-Verd-Signature"))
	if err != nil {
		return ""
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.pair.Key == "" || s.pair.Origin != "" && s.pair.Origin != origin {
		return ""
	}
	mac := hmac.New(sha256.New, []byte(s.pair.Key))
	fmt.Fprintf(mac, "%s\n%s\n%s\n%s\n%s\n%s\n", r.Method, r.Host, r.URL.Path, origin, ts, nonce)
	mac.Write(body)
	if !hmac.Equal(mac.Sum(nil), sig) {
		return ""
	}
	for n, t := range s.seen {
		if t < now-30000 {
			delete(s.seen, n)
		}
	}
	if _, exists := s.seen[nonce]; exists || len(s.seen) >= 512 {
		return ""
	}
	if s.pair.Origin == "" {
		if err := s.save(pairing{Key: s.pair.Key, Origin: origin}); err != nil {
			return ""
		}
	}
	s.seen[nonce] = at
	return s.pair.Key
}

type request struct {
	Source  string `json:"source"`
	Route   string `json:"route,omitempty"`
	Contest int    `json:"contest"`
	Index   string `json:"index"`
	Verdict string `json:"verdict,omitempty"` // on /verdict only
	Auto    bool   `json:"auto,omitempty"`    // a page load asking, not a click: only an automatic handoff answers
}

func (q request) problem() (cf.Problem, bool) {
	if q.Contest < 1 || q.Contest > 999999999 {
		return cf.Problem{}, false
	}
	if q.Source == "cses" && q.Index == "cses" && q.Route == "" || q.Source == "cf" && indexPattern.MatchString(q.Index) && (q.Route == "" || q.Route == "contest" || q.Route == "gym") {
		p := cf.Problem{ContestID: q.Contest, Index: q.Index, Live: q.Route == "contest", Gym: q.Route == "gym"}
		p.Name = p.Code()
		return p, true
	}
	return cf.Problem{}, false
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Type", "application/json")
	// Extension workers use host permissions, not page CORS. No preflight exceptions.
	b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1024))
	if err != nil {
		w.WriteHeader(http.StatusForbidden)
		return
	}
	key := s.authorize(r, b)
	if key == "" {
		w.WriteHeader(http.StatusForbidden)
		return
	}
	// Verify the peer in both directions: a different process occupying the
	// configured port must not be able to fill arbitrary code into a form.
	reply := func(status int, v any) {
		data, err := json.Marshal(v)
		if err != nil {
			w.WriteHeader(500)
			return
		}
		mac := hmac.New(sha256.New, []byte(key))
		fmt.Fprintf(mac, "verd-reply\n%s\n%d\n", r.Header.Get("X-Verd-Nonce"), status)
		mac.Write(data)
		w.Header().Set("X-Verd-Reply", hex.EncodeToString(mac.Sum(nil)))
		w.WriteHeader(status)
		_, _ = w.Write(data)
	}
	switch r.URL.Path {
	case "/ping":
		if r.Method != http.MethodGet && r.Method != http.MethodPost {
			w.WriteHeader(405)
			return
		}
		client := "terminal"
		if s.desktop {
			client = "desktop"
		}
		reply(200, map[string]string{"version": s.version, "handle": s.handle, "client": client})
		return
	case "/pending-submit":
	case "/open":
	case "/verdict":
	default:
		w.WriteHeader(404)
		return
	}
	if r.Method != http.MethodPost && !(r.Method == http.MethodGet && r.URL.Path == "/pending-submit") {
		w.WriteHeader(405)
		return
	}
	var q request
	dec := json.NewDecoder(bytes.NewReader(b))
	dec.DisallowUnknownFields()
	if r.Method == http.MethodGet {
		// Signed one-shot GET only accepts a target in the signed body. Browser
		// fetch forbids GET bodies, so the worker uses the matching POST instead.
		if len(b) == 0 {
			w.WriteHeader(400)
			return
		}
	}
	if dec.Decode(&q) != nil || dec.Decode(new(any)) != io.EOF {
		w.WriteHeader(400)
		return
	}
	p, ok := q.problem()
	if told := r.URL.Path == "/verdict"; !ok || told != (q.Verdict != "") || told && !verdictPattern.MatchString(q.Verdict) {
		w.WriteHeader(400)
		return
	}
	if r.URL.Path == "/open" {
		if err := s.open(p); err != nil {
			reply(409, map[string]string{"error": err.Error()})
			return
		}
		reply(200, map[string]bool{"ok": true})
		return
	}
	s.mu.Lock()
	if r.URL.Path == "/verdict" {
		j := s.judging
		if j == nil || j.Contest != p.ContestID || j.Index != p.Index || s.now().After(j.expires) || s.pair.Key != key {
			s.mu.Unlock()
			w.WriteHeader(204)
			return
		}
		s.judging = nil
		s.mu.Unlock()
		j.verdict(q.Verdict)
		reply(200, map[string]bool{"ok": true})
		return
	}
	next := s.next
	if next == nil || !s.now().Before(next.expires) || next.Contest != p.ContestID || next.Index != p.Index || q.Auto && !next.Auto || s.pair.Key != key || s.pair.Origin != r.Header.Get("Origin") {
		s.mu.Unlock()
		w.WriteHeader(204)
		return
	}
	s.clearLocked()
	if next.Auto && next.verdict != nil {
		next.expires = s.now().Add(10 * time.Minute)
		s.judging = next
	}
	close(next.taken)
	s.mu.Unlock()
	reply(200, next)
}
