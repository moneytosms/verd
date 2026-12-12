// Package bundle checks native executables shipped alongside Verd. The digest
// comes from the build, never a config file, environment variable or sidecar.
package bundle

import (
	"crypto/sha256"
	"fmt"
	"io"
	"os"
	"path/filepath"
)

func VerifiedSibling(exe, name, digest string) (string, error) {
	if !filepath.IsAbs(exe) || !filepath.IsLocal(name) || filepath.Base(name) != name || len(digest) != sha256.Size*2 {
		return "", fmt.Errorf("expected an absolute installation path, sibling name and SHA-256 pin")
	}
	path := filepath.Join(filepath.Dir(exe), name)
	info, err := os.Lstat(path)
	if err != nil || !info.Mode().IsRegular() || info.Mode().Perm()&0111 == 0 {
		return "", fmt.Errorf("missing bundled %s executable; rebuild the desktop package", name)
	}
	f, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer f.Close()
	current, err := f.Stat()
	if err != nil || !os.SameFile(info, current) {
		return "", fmt.Errorf("bundled %s changed during verification", name)
	}
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return "", err
	}
	if fmt.Sprintf("%x", h.Sum(nil)) != digest {
		return "", fmt.Errorf("bundled %s checksum mismatch; rebuild the desktop package", name)
	}
	return path, nil
}
