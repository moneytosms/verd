package main

import (
	"context"
	"errors"
	"github.com/moneytosms/verd/internal/ipc"
	"time"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/tui"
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
