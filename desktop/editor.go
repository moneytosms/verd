package main

import (
	"context"
	"fmt"
	"io"
	"os/exec"
	"regexp"
	"runtime"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/cf"
)

type solution struct{ id, lang string }

func (a *App) prepare(response payload) {
	r, _ := response["result"].(payload)
	path, _ := r["path"].(string)
	id, _ := r["id"].(string)
	lang, _ := r["lang"].(string)
	if path == "" || !problemID.MatchString(id) || !langName.MatchString(lang) {
		return
	}
	a.mu.Lock()
	defer a.mu.Unlock()
	a.prepared[path] = solution{id, lang}
}

var revisionPattern = regexp.MustCompile(`^[a-f0-9]{64}$`)

// File actions use an opaque lookup into the previous edit result. Neither an
// arbitrary WebView path nor source text is accepted. The prepared path
// is passed back to the CLI as an assertion, not as its file selector.
func (a *App) editSource(action string, args []string) payload {
	if action == "read" && len(args) != 1 || action == "save" && len(args) != 3 {
		return failure("arguments", "Expected a prepared file and, for save, the revision and text.")
	}
	if a.cliErr != nil {
		return failure("install", a.cliErr.Error())
	}
	path := args[0]
	a.mu.Lock()
	ref, ok := a.prepared[path]
	a.mu.Unlock()
	if !ok || !a.authorized(path) {
		return failure("file", "Prepare this solution again before editing.")
	}
	argv := []string{"api", action, ref.id, "--lang", ref.lang}
	var input io.Reader
	if action == "save" {
		if !revisionPattern.MatchString(args[1]) || len(args[2]) > 1<<20 || !utf8.ValidString(args[2]) || strings.IndexByte(args[2], 0) >= 0 {
			return failure("arguments", "Expected a revision and at most 1 MiB of UTF-8 text.")
		}
		if !a.writing.TryLock() {
			return failure("busy", "A save is already in progress.")
		}
		defer a.writing.Unlock()
		argv = append(argv, "--revision", args[1])
		input = strings.NewReader(args[2])
	}
	argv = append(argv, "--expect-path", path)
	ctx, cancel := context.WithTimeout(a.ctx, 30*time.Second)
	defer cancel()
	response := executeWithInput(ctx, a.path, argv, input)
	if response["ok"] == true {
		result, _ := response["result"].(payload)
		if result["path"] != path {
			return failure("file", "The active workspace changed. Prepare this solution again.")
		}
	}
	return response
}

// Build a fresh URL from typed IDs. The WebView never navigates to the judge,
// sends code, accesses cookies or submits anything.
func judgePage(raw string) (string, error) {
	p, err := bridge.ParseURL(raw)
	if err != nil {
		return "", err
	}
	if p.Source() == cf.SourceCSES {
		return fmt.Sprintf("https://cses.fi/problemset/submit/%d/", p.ContestID), nil
	}
	route := "contest"
	if p.Gym {
		route = "gym"
	}
	return fmt.Sprintf("%s/%s/%d/submit/%s", cf.BaseURL, route, p.ContestID, p.Index), nil
}

func submitPage(raw string) payload {
	if len(raw) > 4096 {
		return failure("arguments", "Expected an official problem URL.")
	}
	url, err := judgePage(raw)
	if err != nil {
		return failure("arguments", err.Error())
	}
	opener := "xdg-open"
	if runtime.GOOS == "darwin" {
		opener = "/usr/bin/open"
	}
	cmd := exec.Command(opener, url)
	if err := cmd.Start(); err != nil {
		return failure("browser", err.Error())
	}
	go cmd.Wait()
	return success(payload{"url": url})
}
