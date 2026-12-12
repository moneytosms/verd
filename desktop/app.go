package main

import (
	"context"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"

	"github.com/moneytosms/verd/internal/bridge"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

// App exposes exactly Request and Cancel to local web assets.
type App struct {
	ctx        context.Context
	stop       context.CancelFunc
	path       string
	cliErr     error
	choose     func() (string, error)
	notify     func()
	server     *bridge.Server
	port, base int
	bridgeMu   sync.Mutex
	serverErr  error
	inbox      chan cf.Problem
	slots      chan struct{}
	settings   sync.RWMutex
	mu         sync.Mutex
	files      map[string]bool
	cancelRun  context.CancelFunc
}

func newApp(path string, cliErr error) *App {
	ctx, stop := context.WithCancel(context.Background())
	return &App{ctx: ctx, stop: stop, path: path, cliErr: cliErr, files: make(map[string]bool),
		inbox: make(chan cf.Problem, 1), slots: make(chan struct{}, 4)}
}

func configPath() string { return filepath.Join(config.Dir(), "config.toml") }

// A browser request may only queue a preview. It cannot invoke any other
// desktop action, execute a solution, launch an editor or submit code.
func (a *App) enqueue(p cf.Problem) error {
	select {
	case a.inbox <- p:
		if a.notify != nil {
			a.notify()
		}
		return nil
	default:
		return errors.New("another problem is waiting")
	}
}

func (a *App) listen(enable bool) {
	if a.server != nil {
		return
	}
	cfg, err := config.Load(configPath())
	if err != nil {
		a.serverErr = err
		return
	}
	needsConfig := cfg.ExtensionPort == 0
	if needsConfig {
		if !enable {
			a.serverErr = errors.New("Enable browser integration before pairing.")
			return
		}
		cfg.ExtensionPort = 27184
	}
	a.base = cfg.ExtensionPort
	a.port = bridge.DesktopPort(cfg.ExtensionPort)
	a.server, a.serverErr = bridge.ListenDesktop(cfg.ExtensionPort, config.DataDir(), "desktop", cfg.Handle, a.enqueue)
	if needsConfig && a.serverErr == nil {
		if err = config.Set(configPath(), "extension_port", "27184"); err != nil {
			_ = a.server.Close()
			a.server = nil
			a.serverErr = err
		}
	}
}

func (a *App) browser(action string) payload {
	a.bridgeMu.Lock()
	defer a.bridgeMu.Unlock()
	if action == "enableBrowser" {
		if !a.settings.TryLock() {
			return failure("busy", "Wait for the current operation to finish.")
		}
		defer a.settings.Unlock()
		a.listen(true)
	}
	if a.serverErr != nil {
		return failure("bridge", a.serverErr.Error())
	}
	if a.server == nil {
		return failure("bridge", "Browser integration is off.")
	}
	r := payload{"port": a.port, "base": a.base}
	if action == "pair" {
		key, err := a.server.Pair()
		if err != nil {
			return failure("bridge", err.Error())
		}
		r["key"] = key
	}
	return success(r)
}

func (a *App) close() {
	a.stop()
	a.bridgeMu.Lock()
	defer a.bridgeMu.Unlock()
	if a.server != nil {
		_ = a.server.Close()
	}
}

func (a *App) Cancel() bool {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.cancelRun == nil {
		return false
	}
	a.cancelRun()
	return true
}

func (a *App) workspace() payload {
	if !a.settings.TryLock() {
		return failure("busy", "Wait for the current operation to finish.")
	}
	defer a.settings.Unlock()
	if a.choose == nil {
		return failure("unavailable", "Directory picker unavailable.")
	}
	dir, err := a.choose()
	if err != nil {
		return failure("workspace", err.Error())
	}
	if dir != "" {
		if stat, err := os.Stat(dir); err != nil || !stat.IsDir() || !filepath.IsAbs(dir) {
			return failure("workspace", "Choose an existing local directory.")
		}
		if err = config.Set(configPath(), "workspace", dir); err != nil {
			return failure("workspace", err.Error())
		}
		clear(a.files)
	}
	return success(payload{"workspace": dir})
}

// Only solutions previously returned by a trusted CLI operation are eligible
// for a local action. Re-check membership and symlinks at point of use.
func (a *App) authorized(path string) bool {
	a.mu.Lock()
	seen := a.files[path]
	a.mu.Unlock()
	if !seen || !filepath.IsAbs(path) || filepath.Clean(path) != path {
		return false
	}
	cfg, err := config.Load(configPath())
	if err != nil {
		return false
	}
	root := workspace.New(cfg.Workspace).Root
	rel, err := filepath.Rel(root, path)
	if err != nil || !filepath.IsLocal(rel) || len(strings.Split(rel, string(os.PathSeparator))) != 3 || !strings.HasPrefix(filepath.Base(path), "main.") {
		return false
	}
	real, err := filepath.EvalSymlinks(path)
	if err != nil {
		return false
	}
	base, err := filepath.EvalSymlinks(root)
	if err != nil || real != filepath.Join(base, rel) {
		return false
	}
	stat, err := os.Stat(path)
	return err == nil && stat.Mode().IsRegular()
}

func (a *App) remember(response payload) {
	result, _ := response["result"].(payload)
	a.mu.Lock()
	defer a.mu.Unlock()
	record := func(m payload) {
		if path, ok := m["path"].(string); ok && path != "" {
			a.files[path] = true
		}
	}
	record(result)
	items, _ := result["items"].([]any)
	for _, item := range items {
		if m, ok := item.(payload); ok {
			record(m)
		}
	}
}

func (a *App) open(path string) payload {
	// Use the system text editor on macOS and the registered file handler on Linux.
	var cmd *exec.Cmd
	if runtime.GOOS == "darwin" {
		cmd = exec.Command("/usr/bin/open", "-t", path)
	} else {
		cmd = exec.Command("xdg-open", path)
	}
	if err := cmd.Start(); err != nil {
		return failure("editor", err.Error())
	}
	go cmd.Wait()
	return success(payload{"path": path})
}

func (a *App) Request(action string, args []string) payload {
	if a.ctx.Err() != nil {
		return failure("shutdown", "Desktop has closed.")
	}
	if len(args) == 0 {
		switch action {
		case "handoff":
			select {
			case p := <-a.inbox:
				return success(payload{"id": p.Code(), "url": p.URL()})
			default:
				return success(payload{"id": "", "url": ""})
			}
		case "pair", "enableBrowser":
			return a.browser(action)
		case "workspace":
			return a.workspace()
		}
	}
	busy := failure("busy", "Verd is busy. Try again in a moment.")
	if !a.settings.TryRLock() {
		return busy
	}
	defer a.settings.RUnlock()
	select {
	case a.slots <- struct{}{}:
		defer func() { <-a.slots }()
	default:
		return busy
	}
	blocked := failure("file", "Prepare this solution again. It must be a regular file inside your current workspace.")
	if action == "open" && len(args) == 1 {
		if !a.authorized(args[0]) {
			return blocked
		}
		return a.open(args[0])
	}
	argv, ok := command(action, args)
	if !ok {
		return failure("arguments", "Invalid Verd action or arguments.")
	}
	if a.cliErr != nil {
		return failure("install", a.cliErr.Error())
	}
	if action == "test" && !a.authorized(args[0]) || (action == "redo" || action == "replay") && len(args) > 1 && !a.authorized(args[1]) {
		return blocked
	}
	isRun := action == "test" || action == "replay" && args[0] == "run"
	timeout := 60 * time.Second
	if isRun {
		timeout = 5 * time.Minute
	}
	ctx, cancel := context.WithTimeout(a.ctx, timeout)
	defer cancel()
	if isRun {
		a.mu.Lock()
		if a.cancelRun != nil {
			a.mu.Unlock()
			return busy
		}
		a.cancelRun = cancel
		a.mu.Unlock()
		defer func() { a.mu.Lock(); a.cancelRun = nil; a.mu.Unlock() }()
	}
	response := execute(ctx, a.path, argv)
	if response["ok"] == true && (action == "edit" || action == "learn" || action == "redo" || action == "replay") {
		a.remember(response)
	}
	return response
}
