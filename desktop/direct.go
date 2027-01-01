package main

import (
	"bufio"
	"bytes"
	"context"
	"errors"
	"os/exec"
	"strings"
	"syscall"
	"time"
)

// follow makes now the submission the page polls, and stops watching the one before it.
func (a *App) follow(now *submission) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.sub != nil {
		a.sub.stop()
	}
	a.sub = now
}

// directSubmit posts from verd with the saved session, by running the CLI's own submit: the
// session stays in one program. The CLI falls back to the browser and says so.
func (a *App) directSubmit(path, page string) payload {
	if a.cliErr != nil {
		return failure("install", a.cliErr.Error())
	}
	ctx, cancel := context.WithTimeout(a.ctx, 30*time.Minute)
	cmd := exec.CommandContext(ctx, a.path, "submit", path)
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	cmd.Cancel = func() error { return syscall.Kill(-cmd.Process.Pid, syscall.SIGTERM) }
	cmd.WaitDelay = 2 * time.Second
	var problem bytes.Buffer
	cmd.Stderr = &problem
	out, err := cmd.StdoutPipe()
	if err == nil {
		err = cmd.Start()
	}
	if err != nil {
		cancel()
		return failure("process", err.Error())
	}
	now := &submission{text: "Submitting to Codeforces.", stop: cancel}
	a.follow(now)
	go func() {
		defer cancel()
		said, last := []string{}, ""
		for lines := bufio.NewScanner(out); lines.Scan(); {
			if last = strings.TrimSpace(lines.Text()); last == "" {
				continue
			}
			said = append(said, last)
			a.mu.Lock()
			now.text = last
			a.mu.Unlock()
		}
		err := cmd.Wait()
		a.mu.Lock()
		defer a.mu.Unlock()
		now.done = true
		var exit *exec.ExitError
		switch {
		case err == nil:
			now.verdict, now.text = "OK", "Accepted"
		case errors.As(err, &exit) && exit.ExitCode() == 1 && problem.Len() == 0:
			now.verdict = "REJECTED"
		case problem.Len() > 0:
			now.text = strings.TrimPrefix(strings.TrimSpace(problem.String()), "verd: ")
		case len(said) == 0:
			now.text = "The submit stopped before it reached Codeforces."
		}
	}()
	return success(payload{"url": page})
}

// login saves a Codeforces session for direct submit. It goes to the CLI on stdin, never as an
// argument another program could list, and is not kept here.
func (a *App) login(args []string) payload {
	if len(args) != 2 {
		return failure("arguments", "Expected a cookie and a user agent.")
	}
	for _, s := range args {
		if s = strings.TrimSpace(s); s == "" || len(s) > 16384 || strings.ContainsAny(s, "\r\n\x00") {
			return failure("arguments", "Paste the cookie and the user-agent values, one line each.")
		}
	}
	if a.cliErr != nil {
		return failure("install", a.cliErr.Error())
	}
	ctx, cancel := context.WithTimeout(a.ctx, 30*time.Second)
	defer cancel()
	out, code, failed := runCLI(ctx, a.path, []string{"login"}, strings.NewReader(args[0]+"\n"+args[1]+"\n"))
	if failed != nil {
		return failed
	}
	where, ok := strings.CutPrefix(string(out), "saved to ")
	if code != 0 || !ok {
		return failure("login", "The session could not be saved. Run verd login in a terminal to see why.")
	}
	where, _, _ = strings.Cut(where, ". Set ")
	return success(payload{"saved": where})
}
