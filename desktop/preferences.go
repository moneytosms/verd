package main

import (
	"encoding/json"
	"errors"
	"io"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"syscall"

	"github.com/moneytosms/verd/internal/config"
)

// Room for the Vim mappings, even if every byte is escaped in JSON.
const (
	maxPreferences = 32 << 10
	maxVimrc       = 4096
)

// Whole numbers and their limits.
var ranges = map[string][2]float64{"statementWidth": {24, 50}, "testHeight": {20, 65}, "codeSize": {11, 26}}

var choices = map[string][]string{
	"statementView": {"auto", "visible", "hidden"},
	"theme":         {"system", "dark", "night", "ocean", "dusk", "tokyo-night", "dracula", "catppuccin", "gruvbox", "nord", "one-dark", "solarized", "day", "latte", "gruvbox-light", "solarized-light"},
	"surface":       {"matte", "glass", "solid"},
	"font":          {"sans", "serif", "mono"},
	"size":          {"14", "16", "18", "20"},
	"density":       {"regular", "compact"},
	"after":         {"stay", "open"},
	"indent":        {"2", "4", "tab"},
	"starter":       {"auto", "short", "full"},
	"intelligence":  {"off", "manual", "auto"},
}

// This is not a generic key/value store. Reject arbitrary strings, unknown
// fields and nested data before serializing either a read or a write.
func decodePreferences(data []byte) (payload, error) {
	invalid := errors.New("invalid desktop preferences")
	var settings payload
	if len(data) > maxPreferences || json.Unmarshal(data, &settings) != nil || settings == nil {
		return nil, invalid
	}
	for key, value := range settings {
		switch key {
		case "statementWidth", "testHeight", "codeSize":
			n, ok := value.(float64)
			if !ok || n < ranges[key][0] || n > ranges[key][1] || n != float64(int(n)) {
				return nil, invalid
			}
		case "spoilers", "vim", "reduce", "autosave", "showTimer", "wrap", "relative", "brackets":
			if _, ok := value.(bool); !ok {
				return nil, invalid
			}
		case "vimrc":
			s, ok := value.(string)
			if !ok || len(s) > maxVimrc || strings.ContainsRune(s, 0) {
				return nil, invalid
			}
		default:
			s, ok := value.(string)
			if !ok || !slices.Contains(choices[key], s) {
				return nil, invalid
			}
		}
	}
	return settings, nil
}

func loadPreferences(path string) (payload, error) {
	f, err := os.OpenFile(path, os.O_RDONLY|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0)
	if errors.Is(err, os.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil {
		return nil, err
	}
	stat, ok := info.Sys().(*syscall.Stat_t)
	if !ok || !info.Mode().IsRegular() || stat.Nlink != 1 || int(stat.Uid) != os.Geteuid() || info.Mode().Perm()&0077 != 0 {
		return nil, errors.New("desktop.json must be a private regular file owned by you")
	}
	data, err := io.ReadAll(io.LimitReader(f, maxPreferences+1))
	if err != nil {
		return nil, err
	}
	return decodePreferences(data)
}

func storePreferences(path string, settings payload) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, ".desktop-*")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	enc := json.NewEncoder(tmp)
	enc.SetIndent("", "  ")
	// <Esc> stays readable, and the file stays near the size it was checked at.
	enc.SetEscapeHTML(false)
	err = enc.Encode(settings)
	if err == nil {
		err = tmp.Sync()
	}
	if closeErr := tmp.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return err
	}
	return os.Rename(tmp.Name(), path)
}

func (a *App) preferences(action string, args []string) payload {
	a.prefMu.Lock()
	defer a.prefMu.Unlock()
	path := filepath.Join(config.Dir(), "desktop.json")
	if action == "preferences" && len(args) != 0 || action == "savePreferences" && len(args) != 1 {
		return failure("arguments", "Invalid preference arguments.")
	}
	settings, err := loadPreferences(path)
	if err != nil {
		return failure("preferences", "Check desktop.json contents and permissions (0600).")
	}
	if action == "savePreferences" {
		if len(args[0]) > maxPreferences {
			return failure("arguments", "Desktop settings are too large.")
		}
		settings, err = decodePreferences([]byte(args[0]))
		if err != nil {
			return failure("arguments", "Unknown desktop preference or invalid value.")
		}
		if err = storePreferences(path, settings); err != nil {
			return failure("preferences", "Could not save desktop.json.")
		}
	}
	return success(payload{"preferences": settings, "exists": settings != nil})
}
