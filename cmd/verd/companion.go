package main

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"os/signal"
	"strings"
	"time"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/ipc"
	"github.com/moneytosms/verd/internal/tui"
	"golang.org/x/term"
)

func startCompanion(cfg config.Config, ready <-chan struct{}, program func() *tea.Program) (*bridge.Server, string) {
	if cfg.ExtensionPort == 0 {
		return nil, ""
	}
	b, err := bridge.Listen(cfg.ExtensionPort, config.DataDir(), version, cfg.Handle, func(p cf.Problem) error {
		select {
		case <-ready:
		default:
			return errors.New("verd is starting")
		}
		return openInTUI(program(), p)
	})
	if err != nil {
		return nil, "browser companion off: " + err.Error()
	}
	return b, ""
}

func openInTUI(prog *tea.Program, p cf.Problem) error {
	reply := make(chan error, 1)
	prog.Send(tui.BrowserOpen{Problem: p, Reply: reply})
	select {
	case err := <-reply:
		return err
	case <-time.After(3 * time.Second):
		return errors.New("verd is busy")
	}
}

func openHandler(prog *tea.Program) ipc.Handler {
	return func(_ context.Context, req ipc.Request, emit func(ipc.Message)) error {
		p, err := bridge.ParseURL(req.File)
		if err != nil {
			return err
		}
		if err = openInTUI(prog, p); err != nil {
			return err
		}
		emit(ipc.Message{Kind: "done"})
		return nil
	}
}

func runOpen(args []string) error {
	if len(args) != 2 {
		return errors.New("usage: verd open <url>")
	}
	p, err := bridge.ParseURL(args[1])
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	var result ipc.Message
	dialed, err := ipc.Call(ctx, socketPath(), ipc.Request{Cmd: "open", File: p.URL()}, func(m ipc.Message) { result = m })
	if err != nil {
		return err
	}
	if !dialed {
		return errors.New("start verd in another terminal first")
	}
	if result.Kind == "error" {
		return errors.New(result.Text)
	}
	if result.Kind != "done" {
		return errors.New("verd did not acknowledge the request")
	}
	return nil
}

// hostCompanion runs the bridge for one headless command, when no TUI is there to
// do it. It can hand over a Solution but has nowhere to open a Problem.
func hostCompanion(cfg config.Config) (*bridge.Server, string) {
	if cfg.ExtensionPort == 0 {
		return nil, ""
	}
	b, err := bridge.Listen(cfg.ExtensionPort, config.DataDir(), version, cfg.Handle, func(cf.Problem) error {
		return errors.New("open verd first")
	})
	if err != nil {
		return nil, "browser companion off: " + err.Error()
	}
	return b, ""
}

const pairUsage = "usage: verd pair [--auto|--manual]"

// runPair connects the browser companion without opening the TUI: it shows a new
// key, waits for the extension to use it, then offers to turn auto submit on.
func runPair(out io.Writer, in *os.File, path string, args []string) error {
	choice := ""
	switch {
	case len(args) == 2 && (args[1] == "--auto" || args[1] == "--manual"):
		choice = args[1]
	case len(args) != 1:
		return &exitError{2, pairUsage}
	}
	cfg, err := loadConfig(path)
	if err != nil {
		return err
	}
	fresh := cfg.ExtensionPort == 0
	if fresh {
		cfg.ExtensionPort = 27184
	}
	b, note := hostCompanion(cfg)
	if b == nil {
		return &exitError{2, note + ". If verd is open, pair in Settings > Pair browser, or close it and try again."}
	}
	defer b.Close()
	if fresh {
		if err := config.Set(path, "extension_port", fmt.Sprint(cfg.ExtensionPort)); err != nil {
			return err
		}
	}
	key, err := b.Pair()
	if err != nil {
		return err
	}
	fmt.Fprintf(out, "In the Verd popup in your browser, open Manage pairing, choose Terminal and enter:\n\n  port  %d\n  key   %s\n\nThis replaces any earlier key. Waiting for the browser...\n", cfg.ExtensionPort, key)
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt)
	defer cancel()
	ctx, stop := context.WithTimeout(ctx, 5*time.Minute)
	defer stop()
	for !b.Paired() {
		select {
		case <-ctx.Done():
			return &exitError{1, "not paired"}
		case <-time.After(200 * time.Millisecond):
		}
	}
	fmt.Fprintln(out, "Paired.")
	if choice == "" && term.IsTerminal(int(in.Fd())) {
		fmt.Fprint(out, "Should the browser press Submit for you when you submit from verd? [y/N] ")
		line, _ := bufio.NewReader(in).ReadString('\n')
		choice = "--manual"
		if a := strings.ToLower(strings.TrimSpace(line)); a == "y" || a == "yes" {
			choice = "--auto"
		}
	}
	switch {
	case choice == "--auto":
		if err := config.Set(path, "submit_mode", "auto"); err != nil {
			return err
		}
		fmt.Fprintln(out, "Auto submit is on. Turn on Auto-submit in the Verd popup too, and stay signed in to the judge.")
	case choice == "--manual" && cfg.SubmitMode == "auto":
		if err := config.Set(path, "submit_mode", "browser"); err != nil {
			return err
		}
		fmt.Fprintln(out, "Auto submit is off.")
	case cfg.SubmitMode != "auto":
		fmt.Fprintln(out, "To have it press Submit too: verd config set submit_mode auto")
	}
	fmt.Fprintln(out, "If verd is already open, restart it.")
	return nil
}
