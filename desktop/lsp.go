package main

import (
	"context"
	"errors"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf16"
	"unicode/utf8"
)

const maxIntelligenceSource = 256 << 10

type intelligenceService struct {
	serial    sync.Mutex
	mu        sync.Mutex
	current   *languageServer
	path, key string
	cancel    context.CancelFunc
}

func (i *intelligenceService) stop(path string) {
	i.mu.Lock()
	defer i.mu.Unlock()
	if i.cancel != nil && (path == "" || i.path == path) {
		i.cancel()
	}
	if i.current != nil && (path == "" || i.current.path == path) {
		i.current.kill()
		// Give the process owner a bounded chance to reap the child and
		// remove its temporary home before the app itself exits.
		select {
		case <-i.current.ended:
		case <-time.After(time.Second):
		}
		i.current = nil
	}
}

func (a *App) languageQuery(args []string) payload {
	if len(args) < 2 {
		return failure("arguments", "Expected file and action.")
	}
	path, method := args[0], args[1]
	i := &a.intel
	if path != "" && method == "stop" && len(args) == 2 {
		i.stop(path)
		return success(payload{})
	}
	if method == "cancel" && len(args) == 3 {
		i.mu.Lock()
		if i.cancel != nil && i.path == path && i.key == args[2] {
			i.cancel()
		}
		i.mu.Unlock()
		return success(payload{})
	}
	switch method {
	case "hover", "completion", "signatureHelp", "definition":
	default:
		return failure("arguments", "Unsupported language request.")
	}
	if len(args) != 6 || len(args[5]) == 0 || len(args[5]) > 64 {
		return failure("arguments", "Expected source, line, column and request ID.")
	}
	source := args[2]
	if len(source) > maxIntelligenceSource || !utf8.ValidString(source) || strings.ContainsRune(source, 0) {
		return failure("source", "Code intelligence supports UTF-8 solutions up to 256 KiB.")
	}
	line, e1 := strconv.Atoi(args[3])
	col, e2 := strconv.Atoi(args[4])
	if e1 != nil || e2 != nil || !validPosition(source, line, col) {
		return failure("arguments", "Invalid editor position.")
	}
	a.mu.Lock()
	_, known := a.prepared[path]
	a.mu.Unlock()
	if !known || !a.authorized(path) {
		return failure("file", "Prepare this solution before using code intelligence.")
	}
	if languageFor(path) == "" {
		return failure("unsupported", "Code intelligence supports C, C++ and Python.")
	}
	ctx, cancel := context.WithCancel(a.ctx)
	defer cancel()
	i.mu.Lock()
	if i.cancel != nil {
		i.cancel()
	}
	i.cancel = cancel
	i.path = path
	i.key = args[5]
	i.mu.Unlock()
	i.serial.Lock()
	defer i.serial.Unlock()
	if ctx.Err() != nil {
		return success(payload{})
	}
	i.mu.Lock()
	s := i.current
	if s != nil {
		select {
		case <-s.ended:
			s = nil
		default:
		}
	}
	if s == nil || s.path != path {
		if s != nil {
			s.kill()
		}
		var err error
		s, err = launchLanguageServer(a.ctx, path)
		i.current = s
		if err != nil {
			i.mu.Unlock()
			return failure("server", err.Error())
		}
	}
	i.mu.Unlock()
	deadline := time.AfterFunc(8*time.Second, s.kill)
	defer deadline.Stop()
	err := s.syncSource(source)
	if err == nil && ctx.Err() != nil {
		return success(payload{})
	}
	if err == nil {
		raw, e := s.call(ctx, "textDocument/"+method, payload{"textDocument": payload{"uri": s.uri}, "position": payload{"line": line, "character": col}})
		if ctx.Err() != nil {
			return success(payload{})
		}
		if e == nil {
			return success(formatResult(method, raw, s.uri))
		}
		err = e
	}
	if !errors.Is(err, context.Canceled) {
		s.kill()
	}
	return failure("language", "Language server stopped or did not respond. Try again, or disable code intelligence in Settings.")
}

func validPosition(text string, line, col int) bool {
	if line < 0 || col < 0 || line > len(text) || col > len(text) {
		return false
	}
	for ; line > 0; line-- {
		var ok bool
		_, text, ok = strings.Cut(text, "\n")
		if !ok {
			return false
		}
	}
	row, _, _ := strings.Cut(text, "\n")
	for _, r := range row {
		if col == 0 {
			return true
		}
		col -= utf16.RuneLen(r)
		if col < 0 {
			return false
		}
	}
	return col == 0
}
