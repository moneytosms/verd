package main

import (
	"context"
	"errors"
	"io"
	"path/filepath"
	"strings"
	"syscall"
	"testing"
	"time"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/ipc"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/tui"
)

// Exercise the public command, Unix socket, IPC dispatch, and real Bubble Tea
// update loop. Inject the statement loader so this test cannot hit the network.
func TestOpenCommandThroughRunningVerd(t *testing.T) {
	dir := filepath.Dir(shortSock(t))
	if len(dir) >= 60 {
		t.Skip("test runtime directory too long for private socket")
	}
	t.Setenv("XDG_RUNTIME_DIR", dir)
	call := func(url string) error { return run([]string{"open", url}, io.Discard) }
	const url = "https://codeforces.com/contest/1900/problem/A"
	if err := call(url); err == nil || !strings.Contains(err.Error(), "start verd") {
		t.Fatalf("no TUI: %v", err)
	}
	srv, err := ipc.Listen(socketPath())
	if err != nil && !errors.Is(err, syscall.EPERM) {
		t.Fatal(err)
	}
	loaded := make(chan cf.Problem, 1)
	m := tui.New(nil, "", tui.Deps{Load: func(p cf.Problem, _ bool) (*scrape.Detail, error) {
		loaded <- p
		return nil, errors.New("offline fixture")
	}})
	prog := tea.NewProgram(m, tea.WithInput(nil), tea.WithOutput(io.Discard), tea.WithoutRenderer(), tea.WithoutSignalHandler())
	exited := make(chan error, 1)
	go func() { _, err := prog.Run(); exited <- err }()
	defer func() {
		prog.Quit()
		if err := <-exited; err != nil {
			t.Errorf("TUI: %v", err)
		}
	}()
	h := ipcHandler(config.Default(), nil, nil, &submitter{}, prog)
	if srv != nil {
		defer srv.Close()
		go srv.Serve(h)
	} else {
		t.Log("sandbox disallows Unix sockets; testing real dispatch and TUI in process")
		call = func(raw string) error {
			var reply ipc.Message
			err := h(context.Background(), ipc.Request{Cmd: "open", File: raw}, func(m ipc.Message) { reply = m })
			if err == nil && reply.Kind != "done" {
				t.Fatalf("missing acknowledgement: %+v", reply)
			}
			return err
		}
	}
	if err := call("https://cses.fi/problemset/task/1068/"); err == nil || !strings.Contains(err.Error(), "off in Settings") {
		t.Fatalf("disabled source: %v", err)
	}
	if err := call(url); err != nil {
		t.Fatal(err)
	}
	select {
	case p := <-loaded:
		if !p.Live || p.URL() != url {
			t.Fatalf("wrong route: %v", p)
		}
	case <-time.After(2 * time.Second):
		t.Fatal("loader not called")
	}
}
