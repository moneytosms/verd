package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"os"
	"path/filepath"
	"strings"
	"syscall"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

type toolChoice struct{ Mode, Path, Hash string }

var toolUnsafe = errors.New("choose a trusted executable outside your workspace")
var toolConfigErr = errors.New("check Verd's private language-servers folder or reset the server in Settings")

func checkToolDir(dir string) error {
	fi, err := os.Lstat(dir)
	if err != nil {
		return err
	}
	st, ok := fi.Sys().(*syscall.Stat_t)
	if !ok || !fi.IsDir() || fi.Mode().Perm()&0077 != 0 || int(st.Uid) != os.Geteuid() {
		return toolConfigErr
	}
	return nil
}

func toolDigest(path string, executable bool) (string, error) {
	f, err := os.OpenFile(path, os.O_RDONLY|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0)
	if err != nil {
		return "", err
	}
	defer f.Close()
	fi, err := f.Stat()
	if err != nil {
		return "", err
	}
	st, ok := fi.Sys().(*syscall.Stat_t)
	if !ok || !fi.Mode().IsRegular() || fi.Mode().Perm()&0022 != 0 || (st.Uid != 0 && int(st.Uid) != os.Geteuid()) || (executable && fi.Mode().Perm()&0111 == 0) || fi.Size() > 256<<20 {
		return "", toolUnsafe
	}
	hash := sha256.New()
	if _, err = io.CopyN(hash, f, fi.Size()); err != nil {
		return "", err
	}
	return hex.EncodeToString(hash.Sum(nil)), nil
}

func outsideWorkspace(root, path string) bool {
	if !filepath.IsAbs(path) || !filepath.IsAbs(root) {
		return false
	}
	if real, err := filepath.EvalSymlinks(root); err == nil {
		root = real
	}
	rel, err := filepath.Rel(root, path)
	return err == nil && !filepath.IsLocal(rel)
}

func privateTools(root string, create bool) (string, error) {
	dir := filepath.Join(config.Dir(), "language-servers")
	if !filepath.IsAbs(dir) {
		return "", toolConfigErr
	}
	if create {
		if err := os.MkdirAll(dir, 0700); err != nil {
			return "", toolConfigErr
		}
	}
	if err := checkToolDir(dir); err != nil {
		return "", err
	}
	real, err := filepath.EvalSymlinks(dir)
	if err != nil || !outsideWorkspace(root, real) {
		return "", toolConfigErr
	}
	return real, nil
}

func readTool(dir, family string) (toolChoice, error) {
	f, err := os.OpenFile(filepath.Join(dir, family+".json"), os.O_RDONLY|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0)
	if errors.Is(err, os.ErrNotExist) {
		return toolChoice{}, nil
	}
	if err != nil {
		return toolChoice{}, toolConfigErr
	}
	defer f.Close()
	fi, err := f.Stat()
	if err != nil || !fi.Mode().IsRegular() || fi.Mode().Perm()&0077 != 0 || fi.Size() > 8192 {
		return toolChoice{}, toolConfigErr
	}
	st, ok := fi.Sys().(*syscall.Stat_t)
	if !ok || st.Nlink != 1 || int(st.Uid) != os.Geteuid() {
		return toolChoice{}, toolConfigErr
	}
	data, err := io.ReadAll(io.LimitReader(f, 8193))
	var choice toolChoice
	if err != nil || len(data) > 8192 || json.Unmarshal(data, &choice) != nil {
		return toolChoice{}, toolConfigErr
	}
	switch choice.Mode {
	case "system", "plain", "stdio":
	case "clangd":
		if family != "cpp" {
			return toolChoice{}, toolConfigErr
		}
	case "pyright-" + pyrightRelease:
		if family != "python" {
			return toolChoice{}, toolConfigErr
		}
	default:
		return toolChoice{}, toolConfigErr
	}
	return choice, nil
}

func systemNode(root string) string {
	for _, dir := range filepath.SplitList(os.Getenv("PATH")) {
		if !filepath.IsAbs(dir) {
			continue
		}
		path, err := filepath.EvalSymlinks(filepath.Join(dir, "node"))
		if err != nil || !outsideWorkspace(root, path) {
			continue
		}
		fi, err := os.Stat(path)
		if err == nil && fi.Mode().IsRegular() && fi.Mode().Perm()&0111 != 0 && fi.Mode().Perm()&0022 == 0 {
			return path
		}
	}
	return ""
}

// No override means use PATH. The WebView cannot supply paths or command lines.
func managedLanguageTool(lang, path string) (string, []string, error) {
	if lang == "c" {
		lang = "cpp"
	}
	if lang != "cpp" && lang != "python" {
		return "", nil, toolConfigErr
	}
	root := filepath.Dir(filepath.Dir(filepath.Dir(path)))
	dir, err := privateTools(root, false)
	if errors.Is(err, os.ErrNotExist) {
		return "", nil, nil
	}
	if err != nil {
		return "", nil, toolConfigErr
	}
	item, err := readTool(dir, lang)
	if err != nil {
		return "", nil, err
	}
	switch item.Mode {
	case "", "system":
		return "", nil, nil
	case "pyright-" + pyrightRelease:
		toolDir := filepath.Join(dir, item.Mode)
		if err := verifyPyright(toolDir); err != nil {
			return "", nil, err
		}
		node := systemNode(root)
		if node == "" {
			return "", nil, errors.New("Pyright needs Node.js 18 or newer on PATH")
		}
		return node, []string{filepath.Join(toolDir, "langserver.index.js"), "--stdio"}, nil
	}
	real, err := filepath.EvalSymlinks(item.Path)
	if err != nil || item.Path != real || !outsideWorkspace(root, real) {
		return "", nil, toolUnsafe
	}
	hash, err := toolDigest(real, true)
	if err != nil || hash != item.Hash {
		return "", nil, errors.New("language server changed; choose it again in Settings")
	}
	switch item.Mode {
	case "clangd":
		return real, nil, nil
	case "stdio":
		return real, []string{"--stdio"}, nil
	default:
		return real, []string{}, nil
	}
}

func toolStatus(root string) payload {
	result := payload{"version": pyrightRelease, "node": systemNode(root) != ""}
	dir, err := privateTools(root, false)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return failure("config", toolConfigErr.Error())
	}
	for _, family := range []string{"cpp", "python"} {
		label := "System"
		if dir != "" {
			item, e := readTool(dir, family)
			switch {
			case e != nil:
				label = "Needs reset"
			case item.Mode == "pyright-"+pyrightRelease:
				label = "Pyright " + pyrightRelease
			case item.Path != "":
				label = filepath.Base(item.Path)
			}
		}
		result[family] = label
	}
	return success(result)
}

func (a *App) languageTools(args []string) payload {
	if len(args) != 0 && (len(args) != 2 || args[0] != "cpp" && args[0] != "python") {
		return failure("arguments", "Choose a language server in Settings.")
	}
	if !a.dialog.TryLock() {
		return failure("busy", "Another dialog is open.")
	}
	defer a.dialog.Unlock()
	cfg, err := config.Load(configPath())
	if err != nil {
		return failure("config", "Cannot read config.toml.")
	}
	root := workspace.New(cfg.Workspace).Root
	if len(args) == 0 {
		return toolStatus(root)
	}
	family, mode := args[0], args[1]
	item := toolChoice{Mode: mode}
	switch mode {
	case "system":
	case "pyright":
		if family != "python" {
			return failure("arguments", "Pyright is for Python.")
		}
		item.Mode = "pyright-" + pyrightRelease
	case "plain", "stdio", "clangd":
		if mode == "clangd" && family != "cpp" {
			return failure("arguments", "clangd is for C/C++.")
		}
		if a.pickServer == nil {
			return failure("dialog", "Native picker unavailable.")
		}
		selected, err := a.pickServer()
		if err != nil {
			return failure("dialog", "Could not choose a server.")
		}
		if selected == "" {
			return success(payload{"changed": false})
		}
		real, err := filepath.EvalSymlinks(selected)
		if err != nil || len(real) > 4096 || strings.ContainsAny(real, "\r\n") || !outsideWorkspace(root, real) {
			return failure("tool", toolUnsafe.Error())
		}
		hash, err := toolDigest(real, true)
		if err != nil {
			return failure("tool", toolUnsafe.Error())
		}
		item.Path, item.Hash = real, hash
	default:
		return failure("arguments", "Unsupported language server action.")
	}
	if mode != "system" {
		prompt := "Run " + item.Path + " for " + family + "?\n\nThis program will run as you and can read your code. Only continue if you trust it."
		if mode == "pyright" {
			prompt = "Install Microsoft Pyright " + pyrightRelease + " from registry.npmjs.org for Python?\n\nVerd verifies the download and stores it in your personal config directory. Requires Node.js 18+."
		}
		if a.trustTool == nil || !a.trustTool(prompt) {
			return success(payload{"changed": false})
		}
	}
	dir, err := privateTools(root, true)
	if err != nil {
		return failure("config", toolConfigErr.Error())
	}
	if mode == "pyright" {
		if err = preparePyright(a.ctx, filepath.Join(dir, item.Mode), systemNode(root)); err != nil {
			return failure("install", err.Error())
		}
	}
	if err = storePreferences(filepath.Join(dir, family+".json"), payload{"mode": item.Mode, "path": item.Path, "hash": item.Hash}); err != nil {
		return failure("config", toolConfigErr.Error())
	}
	a.intel.stop("")
	return success(payload{"changed": true})
}
