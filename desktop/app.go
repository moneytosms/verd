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
	diagrams   diagramStore
	intel      intelligenceService
	ctx        context.Context
	stop       context.CancelFunc
	path       string
	cliErr     error
	pickServer func() (string, error)
	trustTool  func(string) bool
	choose     func() (string, error)
	save       func(string) (string, error)
	dialog     sync.Mutex
	notify     func()
	server     *bridge.Server
	port, base int
	bridgeMu   sync.Mutex
	serverErr  error
	inbox      chan cf.Problem
	slots      chan struct{}
	settings   sync.RWMutex
	prefMu     sync.Mutex
	mu         sync.Mutex
	files      map[string]bool
	prepared   map[string]solution
	writing    sync.Mutex
	judgeMu    sync.Mutex
	cancelRun  context.CancelFunc
	cancelBig  context.CancelFunc
	sub        *submission
	warmed     map[string]chan payload
	warmedAt   time.Time
}

func newApp(path string, cliErr error) *App {
	ctx, stop := context.WithCancel(context.Background())
	return &App{ctx: ctx, stop: stop, path: path, cliErr: cliErr, files: make(map[string]bool), prepared: make(map[string]solution),
		inbox: make(chan cf.Problem, 1), slots: make(chan struct{}, 4)}
}

// warm starts the first screen's reads while the WebView is still booting. Each
// answer serves one request, and only during startup, so nothing can go stale.
func (a *App) warm() {
	a.warmed = map[string]chan payload{"catalog": make(chan payload, 1), "insights": make(chan payload, 1)}
	a.warmedAt = time.Now()
	for action, answer := range a.warmed {
		a.settings.RLock()
		go func() {
			defer a.settings.RUnlock()
			answer <- a.run(action, nil)
		}()
	}
}

// takeWarm returns the pending answer for this action, if it has not been used yet.
func (a *App) takeWarm(action string) chan payload {
	a.mu.Lock()
	defer a.mu.Unlock()
	answer := a.warmed[action]
	delete(a.warmed, action)
	if time.Since(a.warmedAt) > 5*time.Second {
		return nil
	}
	return answer
}

func configPath() string { return filepath.Join(config.Dir(), "config.toml") }

// A browser request may only queue a preview, or collect a solution the user has
// just submitted. It cannot invoke any other desktop action, execute a solution
// or launch an editor.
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
	a.intel.stop("")
	a.stop()
	// CommandContext terminates the isolated judge helper. Reap it before exit.
	a.judgeMu.Lock()
	a.judgeMu.Unlock()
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

// showFolder opens the workspace in the file manager.
func (a *App) showFolder() payload {
	cfg, err := config.Load(configPath())
	if err != nil {
		return failure("folder", err.Error())
	}
	dir := workspace.New(cfg.Workspace).Root
	if stat, err := os.Stat(dir); err != nil || !stat.IsDir() {
		return failure("folder", "The folder does not exist yet. It is made with your first solution.")
	}
	opener := "xdg-open"
	if runtime.GOOS == "darwin" {
		opener = "/usr/bin/open"
	}
	cmd := exec.Command(opener, dir)
	if err := cmd.Start(); err != nil {
		return failure("folder", "This computer has no app for showing folders. Your solutions are in "+dir)
	}
	done := make(chan error, 1)
	go func() { done <- cmd.Wait() }()
	// It answers at once when there is no file manager to open.
	select {
	case err := <-done:
		if err != nil {
			return failure("folder", "The folder could not be shown. Your solutions are in "+dir)
		}
	case <-time.After(time.Second):
	}
	return success(payload{"path": dir})
}

func (a *App) workspace() payload {
	if !a.settings.TryLock() {
		return failure("busy", "Wait for the current operation to finish.")
	}
	defer a.settings.Unlock()
	if !a.dialog.TryLock() {
		return failure("busy", "A native dialog is already open.")
	}
	defer a.dialog.Unlock()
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
		clear(a.prepared)
		a.intel.stop("")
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
	if action == "diagram" {
		return a.diagrams.load(a.ctx, args)
	}
	if action == "preferences" || action == "savePreferences" {
		return a.preferences(action, args)
	}
	if action == "login" {
		return a.login(args)
	}
	if action == "autoMode" {
		return a.autoMode(args)
	}
	if len(args) == 0 {
		switch action {
		case "submitStatus":
			return a.submitStatus()
		case "handoff":
			select {
			case p := <-a.inbox:
				return success(payload{"id": p.Code(), "url": p.URL()})
			default:
				return success(payload{"id": "", "url": ""})
			}
		case "pair", "enableBrowser":
			return a.browser(action)
		case "folder":
			return a.showFolder()
		case "workspace":
			return a.workspace()
		}
	}
	busy := failure("busy", "Verd is busy. Try again in a moment.")
	if action == "account" {
		// Rewrites the shared config: nothing else may be reading it.
		if !a.settings.TryLock() {
			return busy
		}
		defer a.settings.Unlock()
		return a.run(action, args)
	}
	if !a.settings.TryRLock() {
		return busy
	}
	defer a.settings.RUnlock()
	if len(args) == 0 {
		if answer := a.takeWarm(action); answer != nil {
			return <-answer
		}
	}
	select {
	case a.slots <- struct{}{}:
		defer func() { <-a.slots }()
	default:
		return busy
	}
	if action == "open" && len(args) == 1 {
		if !a.authorized(args[0]) {
			return blockedFile()
		}
		return a.open(args[0])
	}
	if action == "languageTools" {
		return a.languageTools(args)
	}
	if action == "export" {
		return a.exportStats(args)
	}
	if action == "autoSubmit" {
		return a.autoSubmit(args)
	}
	if action == "submitPage" {
		return a.submitPage(args)
	}
	if action == "intelligence" {
		return a.languageQuery(args)
	}
	if action == "read" || action == "save" {
		return a.editSource(action, args)
	}
	if action == "cases" {
		return a.cases(args)
	}
	return a.run(action, args)
}

// run validates a fixed command family and runs it. The caller holds settings.
func (a *App) run(action string, args []string) payload {
	argv, ok := command(action, args)
	if !ok {
		return failure("arguments", "Invalid Verd action or arguments.")
	}
	if a.cliErr != nil {
		return failure("install", a.cliErr.Error())
	}
	if (action == "test" || action == "big") && !a.authorized(args[0]) || (action == "redo" || action == "replay" || action == "stress" || action == "template") && len(args) > 1 && !a.authorized(args[1]) {
		return blockedFile()
	}
	isRun := action == "test" || (action == "replay" || action == "stress") && args[0] == "run"
	timeout := 60 * time.Second
	if isRun {
		timeout = 5 * time.Minute
	}
	ctx, cancel := context.WithTimeout(a.ctx, timeout)
	defer cancel()
	if action == "big" {
		// It fills a quiet moment, so a real run stops it.
		a.mu.Lock()
		a.cancelBig = cancel
		a.mu.Unlock()
	}
	if isRun {
		busy := failure("busy", "Verd is busy. Try again in a moment.")
		a.mu.Lock()
		if a.cancelRun != nil {
			a.mu.Unlock()
			return busy
		}
		a.cancelRun = cancel
		if a.cancelBig != nil {
			a.cancelBig()
			a.cancelBig = nil
		}
		a.mu.Unlock()
		defer func() { a.mu.Lock(); a.cancelRun = nil; a.mu.Unlock() }()
	}
	if action == "problem" {
		argv = append(argv, "--rich")
	}
	if action == "catalog" {
		return executeRaw(ctx, a.path, argv)
	}
	response := execute(ctx, a.path, argv)
	if (action == "problem" || action == "editorial") && response["ok"] == true {
		a.diagrams.register(response)
	}
	if response["ok"] == true && action == "stress" && args[0] == "files" {
		a.prepareHelpers(args[1], response)
	}
	if response["ok"] == true && (action == "edit" || action == "learn" || action == "redo" || action == "replay") {
		a.remember(response)
		if action == "edit" || action == "learn" {
			a.prepare(response)
		}
	}
	return response
}

func blockedFile() payload {
	return failure("file", "Prepare this solution again. It must be a regular file inside your current workspace.")
}

func (a *App) exportStats(args []string) payload {
	if len(args) != 4 || (args[0] != "png" && args[0] != "svg" && args[0] != "pdf") ||
		(args[1] != "light" && args[1] != "dark" && args[1] != "current") ||
		(args[2] != "" && args[2] != "profile") || (args[3] != "" && args[3] != "problems") {
		return failure("arguments", "Choose a format, theme and sharing options.")
	}
	if a.cliErr != nil {
		return failure("install", a.cliErr.Error())
	}
	if !a.dialog.TryLock() {
		return failure("busy", "A native dialog is already open.")
	}
	defer a.dialog.Unlock()
	if a.save == nil {
		return failure("unavailable", "Native file picker unavailable.")
	}
	// The destination comes only from the native dialog, never JavaScript or a URL.
	path, err := a.save(args[0])
	if err != nil {
		return failure("dialog", err.Error())
	}
	if path == "" {
		return success(payload{"path": ""})
	}
	if !filepath.IsAbs(path) || !strings.EqualFold(filepath.Ext(path), "."+args[0]) {
		return failure("extension", "Choose a new file ending in ."+args[0])
	}
	argv := []string{"stats", "export", "--format", args[0], "--theme", args[1], "--output", path, "--json"}
	if args[2] == "profile" {
		argv = append(argv, "--include-profile")
	}
	if args[3] == "problems" {
		argv = append(argv, "--include-problems")
	}
	ctx, cancel := context.WithTimeout(a.ctx, 30*time.Second)
	defer cancel()
	return execute(ctx, a.path, argv)
}
