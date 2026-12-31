package main

import (
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"syscall"
	"unicode/utf8"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

const maxSource = 1 << 20

type sourceResult struct {
	Path     string `json:"path"`
	Revision string `json:"revision"`
	Source   string `json:"source"`
}

func readText(in io.Reader) ([]byte, error) {
	b, err := io.ReadAll(io.LimitReader(in, maxSource+1))
	if err != nil {
		return nil, err
	}
	if len(b) > maxSource || !utf8.Valid(b) || bytes.IndexByte(b, 0) != -1 {
		return nil, errors.New("expected UTF-8 source up to 1 MiB without NUL bytes")
	}
	return b, nil
}

func sourceVersion(b []byte) string { return fmt.Sprintf("%x", sha256.Sum256(b)) }

// The optional path is an assertion only. Always derive the actual file from
// the configured workspace, validated problem ID and language profile.
func apiSource(cfg config.Config, action string, args []string, in io.Reader) (sourceResult, error) {
	var result sourceResult
	var rev, expected string
	if n := len(args); n >= 2 && args[n-2] == "--expect-path" {
		expected = args[n-1]
		args = args[:n-2]
		if !filepath.IsAbs(expected) {
			return result, usageError("expected an absolute path assertion")
		}
	}
	helper := ""
	if len(args) >= 5 && args[3] == "--helper" {
		if helper = args[4]; helper != "gen" && helper != "brute" {
			return result, usageError("expected --helper gen or brute")
		}
		args = append(args[:3:3], args[5:]...)
	}
	if action == "save" {
		if len(args) != 5 || args[3] != "--revision" {
			return result, usageError("expected ID --lang NAME --revision SHA256")
		}
		rev = args[4]
		args = args[:3]
		if _, e := hex.DecodeString(rev); len(rev) != 64 || e != nil {
			return result, usageError("expected SHA256 revision")
		}
	}
	if len(args) != 3 || args[1] != "--lang" {
		return result, usageError("expected ID --lang NAME")
	}
	p, err := parseTarget(args[0])
	if err != nil {
		return result, usageError("expected a problem ID or official problem URL")
	}
	ref, err := solutionRef(cfg, p, args[2])
	if err != nil {
		return result, problemError("language", err)
	}
	file := ref.Path
	if helper != "" {
		file = filepath.Join(filepath.Dir(ref.Path), helper+filepath.Ext(ref.Path))
	}
	if expected != "" && file != expected {
		return result, problemError("workspace", errors.New("workspace changed; reopen this solution"))
	}
	if err = validateSolution(cfg, ref, false); err != nil {
		return result, problemError("workspace", err)
	}
	var data []byte
	if rev != "" {
		data, err = readText(in)
		if err != nil {
			return result, problemError("source", err)
		}
	}
	root, err := os.OpenRoot(workspace.New(cfg.Workspace).Root)
	if err != nil {
		return result, problemError("workspace", err)
	}
	defer root.Close()
	dir := filepath.Dir(ref.Path)
	rel := filepath.Join(filepath.Base(filepath.Dir(dir)), filepath.Base(dir))
	folder, err := root.OpenRoot(rel)
	if err != nil {
		return result, problemError("workspace", err)
	}
	defer folder.Close()
	name := filepath.Base(file)
	if rev != "" {
		err = saveSource(folder, name, rev, data)
	} else {
		data, _, err = diskSource(folder, name)
	}
	if errors.Is(err, errConflict) {
		return result, problemError("conflict", err)
	}
	if err != nil {
		return result, problemError("workspace", err)
	}
	return sourceResult{file, sourceVersion(data), string(data)}, nil
}

func diskSource(dir *os.Root, name string) ([]byte, os.FileInfo, error) {
	f, err := dir.OpenFile(name, os.O_RDONLY|syscall.O_NOFOLLOW|syscall.O_NONBLOCK, 0)
	if err != nil {
		return nil, nil, err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil {
		return nil, nil, err
	}
	if !info.Mode().IsRegular() || info.Sys().(*syscall.Stat_t).Nlink != 1 {
		return nil, nil, errors.New("expected a regular, unlinked solution file")
	}
	b, err := readText(f)
	return b, info, err
}

var errConflict = errors.New("file changed on disk; copy your edits before reloading")

func saveSource(dir *os.Root, name, rev string, data []byte) error {
	// Lock the directory, not the inode we're about to replace. Concurrent
	// Verd saves serialize. Check non-cooperating external edits just before rename.
	lock, err := dir.Open(".")
	if err != nil {
		return err
	}
	defer lock.Close()
	if err = syscall.Flock(int(lock.Fd()), syscall.LOCK_EX|syscall.LOCK_NB); err != nil {
		return fmt.Errorf("workspace busy: %w", err)
	}
	old, info, err := diskSource(dir, name)
	if err != nil {
		return err
	}
	if sourceVersion(old) != rev {
		return errConflict
	}
	if info.Mode().Perm()&0222 == 0 {
		return errors.New("solution is read-only")
	}
	tmp := ".verd-save-" + rand.Text()
	f, err := dir.OpenFile(tmp, os.O_CREATE|os.O_WRONLY|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	defer dir.Remove(tmp)
	if _, err = f.Write(data); err == nil {
		err = f.Chmod(info.Mode().Perm())
	}
	if err == nil {
		err = f.Sync()
	}
	if e := f.Close(); err == nil {
		err = e
	}
	if err != nil {
		return err
	}
	cur, now, err := diskSource(dir, name)
	if err != nil {
		return err
	}
	if !os.SameFile(info, now) || info.Mode() != now.Mode() || !bytes.Equal(cur, old) {
		return errConflict
	}
	return dir.Rename(tmp, name)
}
