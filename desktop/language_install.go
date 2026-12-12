package main

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/sha512"
	"encoding/base64"
	"errors"
	"io"
	"io/fs"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

// Pinned npm metadata: https://registry.npmjs.org/pyright/1.1.414.
// Updating this is a release decision; no registry lookup, npm or lifecycle
// script runs on the user's machine. The bundle has no required dependencies.
const (
	pyrightRelease = "1.1.414"
	pyrightURL     = "https://registry.npmjs.org/pyright/-/pyright-" + pyrightRelease + ".tgz"
	pyrightHash    = "FPZZb51jepDX4eP7TEYDeNFtmE3WgwkkEcJpvH3/QmUSsj0EAy3LXu+xB4T/FWDejtsXlCfFr/rbWFjwuwuXww=="
	maxDownload    = 8 << 20
	maxExpanded    = 36 << 20
)

var brokenPackage = errors.New("could not verify the Pyright package")

// Verify the bytes that can be executed before reusing an existing installation.
func verifyPyright(dir string) error {
	for _, subdir := range []string{dir, filepath.Join(dir, "dist")} {
		if err := checkToolDir(subdir); err != nil {
			return brokenPackage
		}
	}
	for name, want := range map[string]string{
		"package.json":               "5812294e77125cd0221c5268550df318d8471c26252ff4037c74076831475c3b",
		"langserver.index.js":        "f200762078eb9880faf421a5b30f9ef3055b1d85c6f10780d75db4da8d8499f1",
		"dist/pyright-langserver.js": "467344c79457ec74f7f7b6cb0f52c3c5ebc7ea77bf53edeb6d2dc6217687b507",
		"dist/pyright-internal.js":   "41fb260ad72f2a16c5657e1f2fe837104d7529255d0fcd955f48432b276e7cae",
		"dist/vendor.js":             "1c691bf9e3fa954dec751ace203beb5591b46a73e3848af5d1ee011d62540798",
	} {
		got, err := toolDigest(filepath.Join(dir, name), false)
		if err != nil || got != want {
			return brokenPackage
		}
	}
	return nil
}

func downloadPyright(ctx context.Context) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, pyrightURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept-Encoding", "identity")
	client := &http.Client{Timeout: 45 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, err := client.Do(req)
	if err != nil {
		return nil, errors.New("cannot reach registry.npmjs.org")
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK || res.ContentLength > maxDownload {
		return nil, brokenPackage
	}
	data, err := io.ReadAll(io.LimitReader(res.Body, maxDownload+1))
	if err != nil || len(data) > maxDownload {
		return nil, brokenPackage
	}
	return data, nil
}

// dest is a freshly created private directory. The pinned tarball consists
// entirely of regular files. Ignore archive permissions and reject all links.
func unpackPyright(ctx context.Context, data []byte, dest string) error {
	gz, err := gzip.NewReader(bytes.NewReader(data))
	if err != nil {
		return brokenPackage
	}
	defer gz.Close()
	entries := tar.NewReader(io.LimitReader(gz, maxExpanded))
	for n := 0; n < 6200; n++ {
		if err := ctx.Err(); err != nil {
			return err
		}
		h, err := entries.Next()
		if err == io.EOF {
			return nil
		}
		if err != nil || h.Typeflag != tar.TypeReg || h.Size < 0 || h.Size > 8<<20 {
			return brokenPackage
		}
		name, ok := strings.CutPrefix(h.Name, "package/")
		if !ok || len(name) > 512 || !fs.ValidPath(name) || name == "." || strings.Contains(name, "\\") {
			return brokenPackage
		}
		path := filepath.Join(dest, name)
		if err = os.MkdirAll(filepath.Dir(path), 0700); err != nil {
			return err
		}
		f, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
		if err != nil {
			return err
		}
		_, err = io.CopyN(f, entries, h.Size)
		closeErr := f.Close()
		if err != nil {
			return err
		}
		if closeErr != nil {
			return closeErr
		}
	}
	return brokenPackage
}

func stagePyright(ctx context.Context, data []byte, dir string) error {
	digest := sha512.Sum512(data)
	if len(data) > maxDownload || base64.StdEncoding.EncodeToString(digest[:]) != pyrightHash {
		return brokenPackage
	}
	tmp, err := os.MkdirTemp(filepath.Dir(dir), ".install-*")
	if err != nil {
		return err
	}
	defer os.RemoveAll(tmp)
	if err = unpackPyright(ctx, data, tmp); err != nil {
		return err
	}
	if err = verifyPyright(tmp); err != nil {
		return err
	}
	if err = ctx.Err(); err != nil {
		return err
	}
	return os.Rename(tmp, dir)
}

func preparePyright(ctx context.Context, dir, node string) error {
	if node == "" {
		return errors.New("install Node.js 18 or newer on PATH first")
	}
	// No NODE_OPTIONS, workspace working directory or shell on this probe.
	probe, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	cmd := exec.CommandContext(probe, node, "--version")
	cmd.Dir = filepath.Dir(dir)
	cmd.Env = []string{"LANG=C"}
	cmd.WaitDelay = time.Second
	version, err := cmd.Output()
	major, _, _ := strings.Cut(strings.TrimPrefix(strings.TrimSpace(string(version)), "v"), ".")
	num, parseErr := strconv.Atoi(major)
	if err != nil || parseErr != nil || num < 18 {
		return errors.New("install Node.js 18 or newer on PATH first")
	}
	if _, err = os.Lstat(dir); !errors.Is(err, os.ErrNotExist) {
		return verifyPyright(dir)
	}
	data, err := downloadPyright(ctx)
	if err != nil {
		return err
	}
	return stagePyright(ctx, data, dir)
}
