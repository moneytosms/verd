package main

import (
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
	"strconv"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

func TestAutoSubmitNeedsConsentPairingAndAnAuthorizedFile(t *testing.T) {
	app := isolated(t, "")
	if r := requireResult(t, app.Request("autoMode", nil)); r["auto"] != false || r["paired"] != false {
		t.Fatal(r)
	}
	requireFailure(t, app.Request("autoMode", []string{"direct"}), "arguments")
	requireFailure(t, app.Request("submitStatus", nil), "arguments")

	opened := ""
	page, fetch := openPage, fetchStatus
	t.Cleanup(func() { openPage, fetchStatus = page, fetch })
	openPage = func(url string) error { opened = url; return nil }
	fetchStatus = func(context.Context, string, int) ([]cf.Submission, error) {
		t.Error("no handle, no lookup")
		return nil, nil
	}

	if err := os.MkdirAll(config.Dir(), 0o700); err != nil {
		t.Fatal(err)
	}
	cfg, err := config.Load(configPath())
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(workspace.New(cfg.Workspace).Root, "1900", "A", "main.cpp")
	os.MkdirAll(filepath.Dir(path), 0o755)
	os.WriteFile(path, []byte("int main(){}"), 0o644)
	url := "https://codeforces.com/contest/1900/problem/A"
	requireFailure(t, app.Request("autoSubmit", []string{path}), "arguments")
	requireFailure(t, app.Request("autoSubmit", []string{path, url}), "file")
	app.files[path] = true
	requireFailure(t, app.Request("autoSubmit", []string{path, url}), "mode")
	if r := requireResult(t, app.Request("autoMode", []string{"on"})); r["auto"] != true {
		t.Fatal(r)
	}
	requireFailure(t, app.Request("autoSubmit", []string{path, "https://codeforces.com/contest/1900/problem/B"}), "arguments")
	requireFailure(t, app.Request("autoSubmit", []string{path, url}), "pairing")
	if opened != "" {
		t.Fatal("opened the judge without a companion", opened)
	}
	if r := requireResult(t, app.Request("autoMode", []string{"off"})); r["auto"] != false {
		t.Fatal(r)
	}
}

// The whole path: pair, submit, the browser collects the file, the verdict arrives.
func TestAutoSubmitFollowsTheVerdict(t *testing.T) {
	app := isolated(t, "")
	app.ctx = context.Background()
	opened := make(chan string, 1)
	page, fetch := openPage, fetchStatus
	t.Cleanup(func() { openPage, fetchStatus = page, fetch })
	openPage = func(url string) error { opened <- url; return nil }
	var sent atomic.Bool
	accepted := cf.Submission{ID: 7, Verdict: "OK"}
	accepted.Problem.ContestID, accepted.Problem.Index = 1900, "A"
	fetchStatus = func(_ context.Context, handle string, _ int) ([]cf.Submission, error) {
		if handle != "tester" {
			t.Error("wrong handle", handle)
		}
		if !sent.Load() {
			return nil, nil
		}
		return []cf.Submission{accepted}, nil
	}

	// Desktop listens beside the configured port, so that one has to be free too.
	var server *bridge.Server
	var port int
	var err error
	for range 5 {
		l, e := net.Listen("tcp4", "127.0.0.1:0")
		if e != nil {
			t.Fatal(e)
		}
		port = l.Addr().(*net.TCPAddr).Port
		l.Close()
		if server, err = bridge.ListenDesktop(port, config.DataDir(), "desktop", "tester", app.enqueue); err == nil {
			break
		}
	}
	if err != nil {
		t.Fatal(err)
	}
	app.server = server
	os.MkdirAll(config.Dir(), 0o700)
	os.WriteFile(configPath(), fmt.Appendf(nil, "handle = \"tester\"\nsubmit_mode = \"auto\"\nextension_port = %d\n", port), 0o600)
	cfg, err := config.Load(configPath())
	if err != nil {
		t.Fatal(err)
	}
	key, err := server.Pair()
	if err != nil {
		t.Fatal(err)
	}
	post := func(path, body string) (int, string) {
		t.Helper()
		host := fmt.Sprintf("127.0.0.1:%d", port+1)
		origin := "chrome-extension://" + strings.Repeat("a", 32)
		now := strconv.FormatInt(time.Now().UnixMilli(), 10)
		b := make([]byte, 16)
		rand.Read(b)
		nonce := hex.EncodeToString(b)
		mac := hmac.New(sha256.New, []byte(key))
		mac.Write([]byte(strings.Join([]string{"POST", host, path, origin, now, nonce, body}, "\n")))
		req, _ := http.NewRequest("POST", "http://"+host+path, strings.NewReader(body))
		req.Header.Set("Origin", origin)
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Verd-Time", now)
		req.Header.Set("X-Verd-Nonce", nonce)
		req.Header.Set("X-Verd-Signature", hex.EncodeToString(mac.Sum(nil)))
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		got, _ := io.ReadAll(res.Body)
		return res.StatusCode, string(got)
	}
	if code, got := post("/ping", "{}"); code != 200 {
		t.Fatal(code, got)
	}

	path := filepath.Join(workspace.New(cfg.Workspace).Root, "1900", "A", "main.cpp")
	os.MkdirAll(filepath.Dir(path), 0o755)
	os.WriteFile(path, []byte("int main(){}"), 0o644)
	app.files[path] = true
	requireResult(t, app.Request("autoSubmit", []string{path, "https://codeforces.com/contest/1900/problem/A"}))
	if url := <-opened; !strings.HasPrefix(url, "https://codeforces.com/") || !strings.Contains(url, "submit") {
		t.Fatal(url)
	}
	code, got := post("/pending-submit", `{"source":"cf","contest":1900,"index":"A","auto":true}`)
	if code != 200 || !strings.Contains(got, "int main") {
		t.Fatal(code, got)
	}
	sent.Store(true)
	for end := time.Now().Add(20 * time.Second); ; time.Sleep(50 * time.Millisecond) {
		r := requireResult(t, app.Request("submitStatus", nil))
		if r["done"] == true {
			if r["verdict"] != "OK" {
				t.Fatal(r)
			}
			return
		}
		if time.Now().After(end) {
			t.Fatal("no verdict", r)
		}
	}
}

func TestSnippetsCommandTakesOneLanguage(t *testing.T) {
	if got, ok := command("snippets", []string{"cpp"}); !ok || strings.Join(got, " ") != "api snippets cpp" {
		t.Fatal(got, ok)
	}
	for _, args := range [][]string{nil, {"--lang"}, {"cpp", "c"}, {"../x"}} {
		if _, ok := command("snippets", args); ok {
			t.Fatal(args)
		}
	}
}
