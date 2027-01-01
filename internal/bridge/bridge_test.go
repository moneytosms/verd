package bridge

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
)

const (
	chrome  = "chrome-extension://abcaabcaabcaabcaabcaabcaabcaabca"
	firefox = "moz-extension://c6bbfeab-15be-4afe-947e-c7996fd6679b"
	prob    = `{"source":"cf","contest":1900,"index":"A"}`
)

func signed(s *Server, origin, key, path, body string, n int) *http.Request {
	r := httptest.NewRequest("POST", path, strings.NewReader(body))
	r.Host = s.addr
	at := fmt.Sprint(s.now().UnixMilli())
	nonce := fmt.Sprintf("%032x", n)
	mac := hmac.New(sha256.New, []byte(key))
	fmt.Fprintf(mac, "POST\n%s\n%s\n%s\n%s\n%s\n%s", r.Host, path, origin, at, nonce, body)
	r.Header.Set("Origin", origin)
	r.Header.Set("X-Verd-Nonce", nonce)
	r.Header.Set("X-Verd-Time", at)
	r.Header.Set("X-Verd-Signature", hex.EncodeToString(mac.Sum(nil)))
	return r
}
func check(t *testing.T, s *Server, r *http.Request, want int) string {
	t.Helper()
	w := httptest.NewRecorder()
	s.ServeHTTP(w, r)
	if w.Code != want || w.Header().Get("Access-Control-Allow-Origin") != "" || w.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("%s: status %d, want %d", r.URL.Path, w.Code, want)
	}
	if want == 200 {
		mac := hmac.New(sha256.New, []byte(s.pair.Key))
		fmt.Fprintf(mac, "verd-reply\n%s\n%d\n%s", r.Header.Get("X-Verd-Nonce"), want, w.Body.String())
		if hex.EncodeToString(mac.Sum(nil)) != w.Header().Get("X-Verd-Reply") {
			t.Fatal("missing or invalid reply signature")
		}
	}
	return w.Body.String()
}
func TestVerdictOnlyForATakenAutoHandoff(t *testing.T) {
	s, err := newServer(27184, t.TempDir(), "", "", nil)
	if err != nil {
		t.Fatal(err)
	}
	key, _ := s.Pair()
	const ask = `{"source":"cses","contest":1068,"index":"cses","auto":true}`
	const told = `{"source":"cses","contest":1068,"index":"cses","verdict":"WRONG ANSWER"}`
	var got []string
	offer := func() {
		s.Offer(Handoff{Problem: cf.Problem{ContestID: 1068, Index: "cses"}, Ext: "cpp", Source: []byte("x"), Auto: true, Verdict: func(v string) { got = append(got, v) }})
	}
	check(t, s, signed(s, chrome, key, "/ping", "{}", 1), 200)
	check(t, s, signed(s, chrome, key, "/verdict", told, 2), 204)
	offer()
	check(t, s, signed(s, chrome, key, "/verdict", told, 3), 204) // not taken yet
	check(t, s, signed(s, chrome, key, "/pending-submit", ask, 4), 200)
	check(t, s, signed(s, chrome, key, "/verdict", strings.Replace(told, "1068", "1069", 1), 5), 204)
	check(t, s, signed(s, chrome, key, "/verdict", strings.Replace(told, "WRONG ANSWER", "<b>", 1), 6), 400)
	check(t, s, signed(s, chrome, key, "/verdict", ask, 7), 400)
	check(t, s, signed(s, chrome, key, "/open", told, 8), 400)
	check(t, s, signed(s, chrome, key, "/verdict", told, 9), 200)
	check(t, s, signed(s, chrome, key, "/verdict", told, 10), 204) // once
	if len(got) != 1 || got[0] != "WRONG ANSWER" {
		t.Fatal(got)
	}
	offer()
	check(t, s, signed(s, chrome, key, "/pending-submit", ask, 11), 200)
	now := s.now()
	s.now = func() time.Time { return now.Add(11 * time.Minute) }
	check(t, s, signed(s, chrome, key, "/verdict", told, 12), 204)
}
func TestBridgeAccessAndLifetime(t *testing.T) {
	dir := t.TempDir()
	var opened cf.Problem
	s, err := newServer(27184, dir, "v1", "tester", func(p cf.Problem) error { opened = p; return nil })
	if err != nil {
		t.Fatal(err)
	}
	key, err := s.Pair()
	if err != nil {
		t.Fatal(err)
	}
	st, err := os.Stat(s.file)
	if err != nil || st.Mode().Perm() != 0600 {
		t.Fatal("key must be private")
	}
	check(t, s, httptest.NewRequest("GET", "/ping", nil), 403)
	for _, o := range []string{"", "null", "https://codeforces.com", chrome + ".invalid", firefox + "/path"} {
		check(t, s, signed(s, o, key, "/ping", "{}", 1), 403)
	}
	badHost := signed(s, chrome, key, "/ping", "{}", 1)
	badHost.Host = "localhost.evil:27184"
	check(t, s, badHost, 403)
	check(t, s, signed(s, chrome, "wrong", "/ping", "{}", 1), 403)
	check(t, s, signed(s, chrome, key, "/ping", "{}", 1), 200)
	check(t, s, signed(s, chrome, key, "/ping", "{}", 1), 403)
	check(t, s, signed(s, firefox, key, "/ping", "{}", 2), 403)
	check(t, s, signed(s, chrome, key, "/open", prob, 3), 200)
	if opened.Code() != "1900A" {
		t.Fatal(opened)
	}
	check(t, s, signed(s, chrome, key, "/open", `{"source":"cf","contest":1,"index":"../"}`, 4), 400)
	check(t, s, signed(s, chrome, key, "/open", `{"source":"cf","contest":1,"index":"D2","route":"gym"}`, 5), 200)
	if !opened.Gym || !strings.Contains(opened.URL(), "/gym/1/problem/D2") {
		t.Fatal(opened)
	}
	check(t, s, signed(s, chrome, key, "/open", `{"source":"cses","contest":1068,"index":"cses"}`, 6), 200)
	if opened.Code() != "CSES1068" {
		t.Fatal(opened)
	}
	check(t, s, signed(s, chrome, key, "/open", `{"source":"cf","contest":1,"index":"A","command":"foo"}`, 7), 400)
	s2, err := newServer(27184, dir, "", "", nil)
	if err != nil {
		t.Fatal(err)
	}
	check(t, s2, signed(s2, firefox, key, "/ping", "{}", 8), 403)
	newKey, err := s2.Pair()
	if err != nil || newKey == key {
		t.Fatal("rotation failed")
	}
	check(t, s2, signed(s2, chrome, key, "/ping", "{}", 9), 403)
	check(t, s2, signed(s2, firefox, newKey, "/ping", "{}", 10), 200)
}
func TestBridgePendingMatchesOnce(t *testing.T) {
	s, err := newServer(27184, t.TempDir(), "", "", nil)
	if err != nil {
		t.Fatal(err)
	}
	key, err := s.Pair()
	if err != nil {
		t.Fatal(err)
	}
	now := time.Now()
	s.now = func() time.Time { return now }
	check(t, s, signed(s, chrome, key, "/ping", "{}", 1), 200)
	p := cf.Problem{ContestID: 1900, Index: "A"}
	offer := func(src string, auto bool) <-chan struct{} {
		return s.Offer(Handoff{Problem: p, Compiler: 89, Source: []byte(src), Auto: auto})
	}
	taken := offer("example", false)
	// A page that merely loaded gets nothing unless the user chose auto submit.
	byPage := strings.Replace(prob, "}", `,"auto":true}`, 1)
	check(t, s, signed(s, chrome, key, "/pending-submit", byPage, 20), 204)
	check(t, s, signed(s, chrome, key, "/pending-submit", strings.Replace(prob, "1900", "1901", 1), 2), 204)
	got := check(t, s, signed(s, chrome, key, "/pending-submit", prob, 3), 200)
	if !strings.Contains(got, `"source":"example"`) {
		t.Fatal("missing offer")
	}
	select {
	case <-taken:
	default:
		t.Fatal("nobody was told the Solution was taken")
	}
	check(t, s, signed(s, chrome, key, "/pending-submit", prob, 4), 204)
	offer("auto", true)
	if got := check(t, s, signed(s, chrome, key, "/pending-submit", byPage, 21), 200); !strings.Contains(got, `"auto":true`) {
		t.Fatal(got)
	}
	check(t, s, signed(s, chrome, key, "/pending-submit", byPage, 22), 204)
	task := Handoff{Problem: cf.Problem{ContestID: 1068, Index: "cses"}, Ext: "cpp", Source: []byte("x")}
	if s.Offer(task) != nil {
		t.Fatal("CSES has no manual fill")
	}
	task.Auto = true
	s.Offer(task)
	if got := check(t, s, signed(s, chrome, key, "/pending-submit", `{"source":"cses","contest":1068,"index":"cses","auto":true}`, 23), 200); !strings.Contains(got, `"ext":"cpp"`) {
		t.Fatal(got)
	}
	offer("newer", false)
	stale := signed(s, chrome, key, "/pending-submit", prob, 5)
	now = now.Add(3 * time.Minute)
	check(t, s, stale, 403)
	check(t, s, signed(s, chrome, key, "/pending-submit", prob, 6), 204)
	if offer("", false) != nil {
		t.Fatal("empty Solution offered")
	}
}

func TestNativeOpenURL(t *testing.T) {
	for _, u := range []string{"https://codeforces.com/contest/1900/problem/A", "https://codeforces.com/problemset/problem/1900/A", "https://codeforces.com/gym/102030/problem/E1", "https://cses.fi/problemset/task/1068/"} {
		p, e := ParseURL(u)
		if e != nil || p.URL() != strings.TrimSuffix(u, "/") {
			t.Errorf("parse %q: %+v %v", u, p, e)
		}
	}
	for _, u := range []string{"file:///a", "https://codeforces.com/contest/1900/submit/A", "http://codeforces.com/problemset/problem/1900/A", "https://codeforces.com.evil/contest/1900/problem/A", "https://name@cses.fi/problemset/task/1068", "https://codeforces.com/gym/1/problem/../../x"} {
		if _, err := ParseURL(u); err == nil {
			t.Errorf("accepted %q", u)
		}
	}
}

func TestIndependentDesktopEndpoint(t *testing.T) {
	for base, want := range map[int]int{0: 0, 1023: 0, 1024: 1025, 27184: 27185, 65535: 65534, 65536: 0} {
		if got := DesktopPort(base); got != want {
			t.Fatalf("DesktopPort(%d) = %d; want %d", base, got, want)
		}
	}
	dir := t.TempDir()
	terminal, err := newServer(27184, dir, "", "", nil)
	if err != nil {
		t.Fatal(err)
	}
	key, err := terminal.Pair()
	if err != nil {
		t.Fatal(err)
	}
	desktop, err := newClient(27184, dir, "", "", func(p cf.Problem) error {
		if p.Code() != "1900A" {
			t.Fatalf("wrong target: %v", p)
		}
		return nil
	}, true)
	if err != nil {
		t.Fatal(err)
	}
	if desktop.addr != "127.0.0.1:27185" || desktop.file == terminal.file {
		t.Fatal("endpoint collision")
	}
	check(t, desktop, signed(desktop, chrome, key, "/ping", "{}", 1), 403)
	keyD, err := desktop.Pair()
	if err != nil {
		t.Fatal(err)
	}
	check(t, terminal, signed(terminal, chrome, keyD, "/ping", "{}", 2), 403)
	for _, tc := range []struct {
		server      *Server
		key, client string
	}{{desktop, keyD, "desktop"}, {terminal, key, "terminal"}} {
		reply := check(t, tc.server, signed(tc.server, chrome, tc.key, "/ping", "{}", 3), 200)
		if !strings.Contains(reply, `"client":"`+tc.client+`"`) {
			t.Fatal(reply)
		}
	}
	check(t, desktop, signed(desktop, chrome, keyD, "/open", prob, 4), 200)
	check(t, desktop, signed(desktop, chrome, keyD, "/pending-submit", prob, 5), 204)
	// Each app's Solution is only readable with that app's key.
	desktop.Offer(Handoff{Problem: cf.Problem{ContestID: 1900, Index: "A"}, Compiler: 1, Source: []byte("example")})
	check(t, desktop, signed(desktop, chrome, key, "/pending-submit", prob, 6), 403)
	check(t, terminal, signed(terminal, chrome, key, "/pending-submit", prob, 7), 204)
	check(t, desktop, signed(desktop, chrome, keyD, "/pending-submit", prob, 8), 200)
}

func BenchmarkSignedBridgeOpen(b *testing.B) {
	s, err := newServer(27184, b.TempDir(), "", "", func(cf.Problem) error { return nil })
	if err != nil {
		b.Fatal(err)
	}
	key, err := s.Pair()
	if err != nil {
		b.Fatal(err)
	}
	now := time.Now()
	s.now = func() time.Time { return now }
	b.ReportAllocs()
	for i := 0; b.Loop(); i++ {
		// Simulate a steady session, letting the replay cache expire.
		now = now.Add(250 * time.Millisecond)
		w := httptest.NewRecorder()
		s.ServeHTTP(w, signed(s, chrome, key, "/open", prob, i))
		if w.Code != 200 {
			b.Fatal(w.Code)
		}
	}
}
