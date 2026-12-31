package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/bundle"
	"github.com/moneytosms/verd/internal/cf"
)

type solution struct {
	id, lang string
	// main is the solution a brute or gen file belongs to; helper is which of them this is.
	main, helper string
}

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
	a.prepared[path] = solution{id: id, lang: lang}
}

// The two stress helpers sit beside a prepared solution. Only their two names are
// ever editable, and only while that solution is.
func (a *App) prepareHelpers(main string, response payload) {
	r, _ := response["result"].(payload)
	files, _ := r["files"].([]any)
	a.mu.Lock()
	defer a.mu.Unlock()
	owner, ok := a.prepared[main]
	if !ok {
		return
	}
	for _, f := range files {
		m, _ := f.(payload)
		kind, _ := m["kind"].(string)
		path, _ := m["path"].(string)
		if (kind == "gen" || kind == "brute") && path == filepath.Join(filepath.Dir(main), kind+filepath.Ext(main)) {
			a.prepared[path] = solution{owner.id, owner.lang, main, kind}
		}
	}
}

var revisionPattern = regexp.MustCompile(`^[a-f0-9]{64}$`)

// Source text travels on stdin only. The prepared path goes back to the CLI
// as an assertion, not as its file selector.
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
	main := path
	if ref.main != "" {
		main = ref.main
	}
	if !ok || !a.authorized(main) {
		return failure("file", "Prepare this solution again before editing.")
	}
	argv := []string{"api", action, ref.id, "--lang", ref.lang}
	if ref.helper != "" {
		argv = append(argv, "--helper", ref.helper)
	}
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

// Test cases of a prepared solution. Input and expected output hold newlines,
// so they travel on stdin, never through command() or argv.
func (a *App) cases(args []string) payload {
	bad := failure("arguments", "Expected list, save or delete for a solution's tests.")
	if len(args) < 2 {
		return bad
	}
	op, path := args[0], args[1]
	argv := []string{"api", "cases", op, path}
	var input io.Reader
	switch {
	case op == "list" && len(args) == 2:
	case op == "delete" && len(args) == 3 && customName.MatchString(args[2]):
		argv = append(argv, "--name", args[2])
	case op == "save" && len(args) == 5 && (args[2] == "" || customName.MatchString(args[2])):
		for _, text := range args[3:] {
			if len(text) > 1<<20 || !utf8.ValidString(text) || strings.IndexByte(text, 0) >= 0 {
				return failure("arguments", "Test input and output are UTF-8 text up to 1 MiB each.")
			}
		}
		data, err := json.Marshal(map[string]string{"input": args[3], "expected": args[4]})
		if err != nil {
			return bad
		}
		input = bytes.NewReader(data)
		if args[2] != "" {
			argv = append(argv, "--name", args[2])
		}
	default:
		return bad
	}
	if a.cliErr != nil {
		return failure("install", a.cliErr.Error())
	}
	if !a.authorized(path) {
		return blockedFile()
	}
	if op != "list" {
		if !a.writing.TryLock() {
			return failure("busy", "A save is already in progress.")
		}
		defer a.writing.Unlock()
	}
	ctx, cancel := context.WithTimeout(a.ctx, 30*time.Second)
	defer cancel()
	return executeWithInput(ctx, a.path, argv, input)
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

var judgeSHA256 string

func judgeBinary() (string, error) {
	if judgeSHA256 == "" {
		return "", fmt.Errorf("the private judge window is unavailable in this build")
	}
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	return bundle.VerifiedSibling(exe, "verd-judge", judgeSHA256)
}

func (a *App) submitPage(args []string) payload {
	if len(args) < 1 || len(args) > 2 || len(args[0]) > 4096 {
		return failure("arguments", "Expected an official problem URL.")
	}
	url, err := judgePage(args[0])
	if err != nil {
		return failure("arguments", err.Error())
	}
	if len(args) == 2 {
		if args[1] != "compact" && args[1] != "remember" {
			return failure("arguments", "Unknown window type.")
		}
		if !a.judgeMu.TryLock() {
			return failure("busy", "Close the existing judge window first.")
		}
		defer a.judgeMu.Unlock()
		exe, err := judgeBinary()
		if err != nil {
			return failure("window", err.Error()+". Choose the system browser instead.")
		}
		argv := []string{url}
		if args[1] == "remember" {
			argv = append(argv, "--remember")
		}
		// No shell, no code or credentials passed, and no automatic browser fallback.
		cmd := exec.CommandContext(a.ctx, exe, argv...)
		err = cmd.Run()
		if err == nil {
			return success(payload{"url": url})
		}
		// Only the helper's explicit "Use browser" gesture returns status 3.
		exit, ok := err.(*exec.ExitError)
		if !ok || exit.ExitCode() != 3 || a.ctx.Err() != nil {
			return failure("window", "The judge window could not complete this page. Choose the system browser to continue manually.")
		}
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
