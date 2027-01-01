package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/bundle"
)

// Packages fail closed if the matching CLI is missing or changed. Unbundled
// development builds resolve VERD_CLI or PATH, never a relative sibling.
var cliSHA256 string

func locateCLI(exe, digest string) (string, error) {
	if digest == "" {
		if p := os.Getenv("VERD_CLI"); p != "" {
			if !filepath.IsAbs(p) {
				return "", errors.New("VERD_CLI must be an absolute executable path")
			}
			return exec.LookPath(p)
		}
		return exec.LookPath("verd")
	}
	return bundle.VerifiedSibling(exe, "verd", digest)
}

var (
	problemID  = regexp.MustCompile(`(?i)^([1-9][0-9]{0,8}[A-Z][A-Z0-9]{0,7}|cses:?[1-9][0-9]{0,8}|0First)$`)
	langName   = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_+.-]{0,47}$`)
	handleName = regexp.MustCompile(`^[A-Za-z0-9_.-]{1,24}$`)
	lineNumber = regexp.MustCompile(`^[1-9][0-9]{0,6}$`)
	customName = regexp.MustCompile(`^custom-[1-9][0-9]{0,5}$`)
)

func target(s string) bool {
	if problemID.MatchString(s) {
		return true
	}
	_, err := bridge.ParseURL(s)
	return err == nil
}

func language(args []string) bool {
	return len(args) == 0 || len(args) == 2 && args[0] == "--lang" && langName.MatchString(args[1])
}

func listFlags(args []string) bool {
	seen := map[string]bool{}
	for len(args) > 0 {
		flag := args[0]
		if seen[flag] {
			return false
		}
		seen[flag] = true
		args = args[1:]
		if flag == "--refresh" {
			continue
		}
		if len(args) == 0 {
			return false
		}
		value := args[0]
		args = args[1:]
		switch flag {
		case "--query":
			if len(value) > 256 || strings.HasPrefix(value, "-") {
				return false
			}
		case "--limit", "--offset", "--max-rating":
			n, err := strconv.ParseUint(value, 10, 31)
			if err != nil || flag == "--limit" && (n == 0 || n > 500) {
				return false
			}
		case "--source":
			if value != "cf" && value != "cses" {
				return false
			}
		case "--status":
			if value != "solved" && value != "unsolved" && value != "attempted" {
				return false
			}
		default:
			return false
		}
	}
	return true
}

var (
	contestID   = regexp.MustCompile(`^[1-9][0-9]{0,8}$`)
	contestWhen = []string{"upcoming", "running", "past"}
)

func contestFlags(args []string) bool {
	for len(args) > 0 {
		if args[0] == "--refresh" {
			args = args[1:]
			continue
		}
		if len(args) < 2 {
			return false
		}
		v := args[1]
		switch args[0] {
		case "--query":
			if len(v) > 256 || strings.HasPrefix(v, "-") {
				return false
			}
		case "--when":
			if !slices.Contains(contestWhen, v) {
				return false
			}
		case "--limit":
			if !contestID.MatchString(v) {
				return false
			}
		default:
			return false
		}
		args = args[2:]
	}
	return true
}

// roundStart is the IDs and then --minutes, --name and --start with a value each.
func roundStart(args []string) bool {
	n := 0
	for n < len(args) && problemID.MatchString(args[n]) {
		n++
	}
	rest := args[n:]
	return n > 0 && len(rest) == 6 && rest[0] == "--minutes" && lineNumber.MatchString(rest[1]) &&
		rest[2] == "--name" && !strings.HasPrefix(rest[3], "-") && rest[4] == "--start" && unixTime.MatchString(rest[5])
}

var unixTime = regexp.MustCompile(`^[1-9][0-9]{0,10}$`)

// Only fixed command families, never shell text, executables or env from WebKit.
func command(action string, args []string) ([]string, bool) {
	if len(args) > 17 {
		return nil, false
	}
	for _, s := range args {
		if len(s) > 4096 || strings.ContainsAny(s, "\r\n\x00") || s == "--here" || s == "--help" || s == "-h" {
			return nil, false
		}
	}
	n := len(args)
	valid := false
	switch action {
	case "list":
		valid = listFlags(args)
	case "problem", "editorial":
		valid = n == 1 && target(args[0])
	case "doctor", "stats", "catalog", "insights", "syncHistory":
		valid = n == 0
	case "contests":
		valid = contestFlags(args)
	case "contest":
		valid = n == 1 && (args[0] == "status" || args[0] == "end") || n == 2 && args[0] == "status" && args[1] == "--refresh" ||
			(n == 2 || n == 3 && args[2] == "--practice") && args[0] == "start" && contestID.MatchString(args[1])
	case "round":
		valid = n == 1 && args[0] == "end" || n > 1 && args[0] == "start" && roundStart(args[1:]) ||
			(n == 2 || n == 3 && args[2] == "--undo") && args[0] == "pass" && problemID.MatchString(args[1])
	case "mark":
		valid = n == 2 && target(args[0]) && (args[1] == "solved" || args[1] == "clear")
	case "account":
		valid = n == 1 && (args[0] == "" || handleName.MatchString(args[0]))
	case "edit":
		rest := slices.Clone(args)
		if n > 2 && args[n-2] == "--indent" {
			valid = slices.Contains([]string{"2", "4", "tab"}, args[n-1])
			if !valid {
				break
			}
			rest = rest[:n-2]
		}
		if len(rest) > 1 && rest[len(rest)-1] == "--short" {
			rest = rest[:len(rest)-1]
		}
		valid = len(rest) > 0 && target(rest[0]) && language(rest[1:])
	case "test", "big":
		valid = n == 1 && filepath.IsAbs(args[0])
	case "stress":
		valid = (n == 2 && args[0] == "files" || args[0] == "run" && (n == 2 || n == 3 && args[2] == "--large")) && filepath.IsAbs(args[1])
	case "template":
		valid = n >= 2 && filepath.IsAbs(args[1]) && (n == 2 && (args[0] == "undo" || args[0] == "reset") || n == 3 && args[0] == "save" && lineNumber.MatchString(args[2]))
	case "snippets":
		valid = n == 1 && langName.MatchString(args[0])
	case "learn":
		valid = language(args)
	case "redo":
		valid = n == 1 && args[0] == "list" || n >= 2 && filepath.IsAbs(args[1]) &&
			(n == 2 && (args[0] == "later" || args[0] == "done" || args[0] == "add") ||
				n == 3 && args[0] == "add" && len(args[2]) <= 512 && !strings.HasPrefix(args[2], "-"))
	case "replay":
		valid = n == 1 && args[0] == "list" || n == 2 && filepath.IsAbs(args[1]) &&
			(args[0] == "show" || args[0] == "run" || args[0] == "forget")
	}
	if !valid {
		return nil, false
	}
	if action == "learn" || action == "redo" || action == "replay" {
		return append(append([]string{action}, args...), "--json"), true
	}
	if action == "syncHistory" {
		action = "sync"
	}
	return append([]string{"api", action}, args...), true
}

type payload = map[string]any

func success(result payload) payload {
	return payload{"schema_version": 1, "ok": true, "result": result}
}

func failure(code, message string) payload {
	return payload{"schema_version": 1, "ok": false, "error": payload{"code": code, "message": message}}
}

// Consume truncated stdout so a child cannot block on a full pipe.
type boundedOutput struct {
	buf      bytes.Buffer
	overflow bool
}

const maxOutput = 8 << 20

func (b *boundedOutput) Write(p []byte) (int, error) {
	n := min(len(p), maxOutput-b.buf.Len())
	if n < len(p) {
		b.overflow = true
	}
	b.buf.Write(p[:n])
	return len(p), nil
}

func execute(ctx context.Context, path string, argv []string) payload {
	return executeWithInput(ctx, path, argv, nil)
}

func executeWithInput(ctx context.Context, path string, argv []string, input io.Reader) payload {
	out, code, failed := runCLI(ctx, path, argv, input)
	if failed != nil {
		return failed
	}
	var response payload
	if json.Unmarshal(out, &response) == nil && response["schema_version"] == float64(1) {
		ok, typed := response["ok"].(bool)
		_, result := response["result"].(payload)
		e, hasError := response["error"].(payload)
		_, hasMessage := e["message"].(string)
		_, hasCode := e["code"].(string)
		if typed && (ok && result && code < 2 || !ok && hasError && hasCode && hasMessage) {
			return response
		}
	}
	return protocolFailure()
}

// executeRaw passes a large successful result through undecoded: Wails encodes
// it again anyway, and a map of a whole catalog costs tens of milliseconds.
func executeRaw(ctx context.Context, path string, argv []string) payload {
	out, code, failed := runCLI(ctx, path, argv, nil)
	if failed != nil {
		return failed
	}
	var response struct {
		Version int             `json:"schema_version"`
		OK      bool            `json:"ok"`
		Result  json.RawMessage `json:"result"`
		Error   *struct {
			Code    *string `json:"code"`
			Message *string `json:"message"`
		} `json:"error"`
	}
	if json.Unmarshal(out, &response) == nil && response.Version == 1 {
		if response.OK && code < 2 && len(response.Result) > 0 && response.Result[0] == '{' {
			return payload{"schema_version": 1, "ok": true, "result": response.Result}
		}
		if e := response.Error; !response.OK && e != nil && e.Code != nil && e.Message != nil {
			return failure(*e.Code, *e.Message)
		}
	}
	return protocolFailure()
}

func protocolFailure() payload {
	return failure("protocol", "Expected Verd JSON v1. Rebuild the desktop and CLI together.")
}

// runCLI returns the CLI's stdout and exit status, or the failure to report.
func runCLI(ctx context.Context, path string, argv []string, input io.Reader) ([]byte, int, payload) {
	var stdout boundedOutput
	cmd := exec.CommandContext(ctx, path, argv...)
	cmd.Stdout = &stdout
	cmd.Stdin = input
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	// Give the CLI time to reap separately grouped compiler/test descendants.
	cmd.Cancel = func() error {
		err := syscall.Kill(-cmd.Process.Pid, syscall.SIGINT)
		if errors.Is(err, syscall.ESRCH) {
			return os.ErrProcessDone
		}
		return err
	}
	cmd.WaitDelay = 2 * time.Second
	err := cmd.Run()
	if ctx.Err() != nil {
		if errors.Is(ctx.Err(), context.DeadlineExceeded) {
			return nil, 0, failure("timeout", "Verd timed out. Try again or run verd doctor.")
		}
		return nil, 0, failure("cancelled", "Run cancelled.")
	}
	if err != nil {
		var exit *exec.ExitError
		if !errors.As(err, &exit) || exit.ExitCode() < 1 || exit.ExitCode() > 2 {
			return nil, 0, failure("process", "Could not run Verd. Check your installation.")
		}
	}
	if stdout.overflow {
		return nil, 0, failure("oversize", "Verd returned more than 8 MiB. Reduce the result size.")
	}
	return stdout.buf.Bytes(), cmd.ProcessState.ExitCode(), nil
}
