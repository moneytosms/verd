package main

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/store"
	"github.com/moneytosms/verd/internal/submit"
)

const extensionOrigin = "chrome-extension://abcaabcaabcaabcaabcaabcaabcaabca"

// companionPost is a signed request from the browser, over real HTTP.
func companionPost(t *testing.T, port int, key, path, body string) (int, string) {
	t.Helper()
	host := fmt.Sprintf("127.0.0.1:%d", port)
	raw := make([]byte, 16)
	rand.Read(raw)
	nonce, at := hex.EncodeToString(raw), fmt.Sprint(time.Now().UnixMilli())
	mac := hmac.New(sha256.New, []byte(key))
	fmt.Fprintf(mac, "POST\n%s\n%s\n%s\n%s\n%s\n%s", host, path, extensionOrigin, at, nonce, body)
	r, _ := http.NewRequest("POST", "http://"+host+path, strings.NewReader(body))
	r.Header.Set("Origin", extensionOrigin)
	r.Header.Set("X-Verd-Time", at)
	r.Header.Set("X-Verd-Nonce", nonce)
	r.Header.Set("X-Verd-Signature", hex.EncodeToString(mac.Sum(nil)))
	res, err := http.DefaultClient.Do(r)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(res.Body)
	return res.StatusCode, string(b)
}

func freePort(t *testing.T) int {
	ln, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer ln.Close()
	return ln.Addr().(*net.TCPAddr).Port
}

func pairedCompanion(t *testing.T) (*bridge.Server, int, string) {
	port := freePort(t)
	b, err := bridge.Listen(port, t.TempDir(), "", "", func(cf.Problem) error { return nil })
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { b.Close() })
	key, err := b.Pair()
	if err != nil {
		t.Fatal(err)
	}
	if code, _ := companionPost(t, port, key, "/ping", "{}"); code != 200 || !b.Paired() {
		t.Fatal("not paired", code)
	}
	return b, port, key
}

func TestAutoSubmitHandsOverOnPageLoad(t *testing.T) {
	var calls []ran
	s := testSubmitter(t, fakeCF(t, "OK"), &calls)
	s.cfg.SubmitMode = "auto"
	s.interval = 150 * time.Millisecond // the browser comes first
	b, port, key := pairedCompanion(t)
	s.companion = b
	st, err := s.begin(context.Background(), cf.Problem{ContestID: 1900, Index: "A"}, "cpp")
	if err != nil {
		t.Fatal(err)
	}
	if len(calls) != 2 || calls[1].argv[0] != "xdg-open" || strings.Contains(strings.Join(st.Notes, " "), "paste") {
		t.Fatal(calls, st.Notes)
	}
	code, got := companionPost(t, port, key, "/pending-submit", `{"source":"cf","contest":1900,"index":"A","auto":true}`)
	if code != 200 || !strings.Contains(got, `"compiler":89`) || !strings.Contains(got, "int main") {
		t.Fatal(code, got)
	}
	var out bytes.Buffer
	if err := printSubmit(&out, st); err != nil || !strings.Contains(out.String(), "is submitting it") || !strings.Contains(out.String(), "Accepted") {
		t.Fatal(err, out.String())
	}
}

func TestAutoSubmitCSESReadsTheResult(t *testing.T) {
	var calls []ran
	s := testSubmitter(t, fakeCF(t, "OK"), &calls)
	s.cfg.SubmitMode = "auto"
	s.patience = time.Millisecond
	b, port, key := pairedCompanion(t)
	s.companion = b
	p := cf.Problem{ContestID: 1068, Index: "cses"}
	ref, err := solutionRef(s.cfg, p, "cpp")
	if err != nil {
		t.Fatal(err)
	}
	os.MkdirAll(filepath.Dir(ref.Path), 0o755)
	os.WriteFile(ref.Path, []byte("int main(){}"), 0o644)
	st, err := s.begin(context.Background(), p, "cpp")
	if err != nil {
		t.Fatal(err)
	}
	if u := <-st.Updates; !strings.Contains(u.Text, "has not picked it up") || u.Final {
		t.Fatal(u)
	}
	if code, got := companionPost(t, port, key, "/pending-submit", `{"source":"cses","contest":1068,"index":"cses","auto":true}`); code != 200 {
		t.Fatal(code, got)
	}
	if u := <-st.Updates; !strings.Contains(u.Text, "is submitting it") || u.Final {
		t.Fatal(u)
	}
	if code, got := companionPost(t, port, key, "/verdict", `{"source":"cses","contest":1068,"index":"cses","verdict":"ACCEPTED"}`); code != 200 {
		t.Fatal(code, got)
	}
	if u := <-st.Updates; !u.Final || u.Submission.Verdict != "OK" || u.Text != "Accepted" {
		t.Fatal(u)
	}
	if _, open := <-st.Updates; open {
		t.Fatal("one result, then the end")
	}
	if got, _ := s.store.Statuses(); got["1068cses"] != store.StatusSolved {
		t.Fatal(got)
	}

	s.verdictWait = time.Millisecond
	if st, err = s.begin(context.Background(), p, "cpp"); err != nil {
		t.Fatal(err)
	}
	companionPost(t, port, key, "/pending-submit", `{"source":"cses","contest":1068,"index":"cses","auto":true}`)
	var last submit.Update
	for last = range st.Updates {
	}
	if last.Final || !strings.Contains(last.Text, "mark the Problem solved") {
		t.Fatal(last)
	}
}

// Turning auto off in the config applies to the next submit, and the compact window wins over it.
func TestAutoSubmitNeedsBothSettingsAndAPairing(t *testing.T) {
	for name, tc := range map[string]struct {
		saved, note string
		companion   bool
	}{
		"switched off": {`submit_mode = "browser"`, "", true},
		"compact":      {"submit_mode = \"auto\"\nsubmit_window = \"compact\"", "", true},
		"not paired":   {`submit_mode = "auto"`, "pair your browser", false},
	} {
		t.Run(name, func(t *testing.T) {
			var calls []ran
			s := testSubmitter(t, fakeCF(t, "OK"), &calls)
			s.cfg.SubmitMode = "auto"
			s.settingsPath = filepath.Join(t.TempDir(), "config.toml")
			os.WriteFile(s.settingsPath, []byte(tc.saved), 0o600)
			b, port, key := pairedCompanion(t)
			if tc.companion {
				s.companion = b
			}
			st, err := s.begin(context.Background(), cf.Problem{ContestID: 1900, Index: "A"}, "cpp")
			if err != nil {
				t.Fatal(err)
			}
			if !strings.Contains(strings.Join(st.Notes, " "), tc.note) {
				t.Fatal(st.Notes)
			}
			if code, _ := companionPost(t, port, key, "/pending-submit", `{"source":"cf","contest":1900,"index":"A","auto":true}`); code != 204 {
				t.Fatal("handed over", code)
			}
			for range st.Updates {
			}
		})
	}
}

func TestPairCommandWithoutTUI(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("XDG_CONFIG_HOME", dir)
	t.Setenv("XDG_DATA_HOME", dir)
	path := filepath.Join(dir, "config.toml")
	port := freePort(t)
	os.WriteFile(path, fmt.Appendf(nil, "extension_port = %d\n", port), 0o600)
	stdin, _ := os.Open(os.DevNull)
	defer stdin.Close()
	pr, pw := io.Pipe()
	done := make(chan error, 1)
	go func() { done <- runPair(pw, stdin, path, []string{"pair", "--auto"}); pw.Close() }()
	var shown strings.Builder
	buf := make([]byte, 4096)
	keyLine := regexp.MustCompile(`key +([A-Za-z0-9_-]{43})`)
	for !keyLine.MatchString(shown.String()) {
		n, err := pr.Read(buf)
		if err != nil {
			t.Fatal(err, shown.String())
		}
		shown.Write(buf[:n])
	}
	go io.Copy(io.Discard, pr)
	if code, _ := companionPost(t, port, keyLine.FindStringSubmatch(shown.String())[1], "/ping", "{}"); code != 200 {
		t.Fatal(code)
	}
	if err := <-done; err != nil {
		t.Fatal(err)
	}
	if cfg, err := config.Load(path); err != nil || cfg.SubmitMode != "auto" {
		t.Fatal(err, cfg.SubmitMode)
	}
}
