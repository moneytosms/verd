package bundle

import (
	"crypto/sha256"
	"fmt"
	"os"
	"path/filepath"
	"testing"
)

func TestVerifiedSibling(t *testing.T) {
	dir := t.TempDir()
	exe := filepath.Join(dir, "verd")
	path := filepath.Join(dir, "verd-judge")
	body := []byte("test fixture")
	sum := fmt.Sprintf("%x", sha256.Sum256(body))
	if err := os.WriteFile(path, body, 0700); err != nil {
		t.Fatal(err)
	}
	if got, err := VerifiedSibling(exe, "verd-judge", sum); err != nil || got != path {
		t.Fatalf("got %q, %v", got, err)
	}
	if err := os.Symlink(path, path+"-link"); err != nil {
		t.Fatal(err)
	}
	for _, bad := range [][3]string{{exe, "verd-judge", ""}, {exe, "verd-judge", fmt.Sprintf("%064d", 0)}, {exe, "verd-judge-link", sum}, {exe, "../verd-judge", sum}, {"verd", "verd-judge", sum}, {exe, "missing", sum}} {
		if _, err := VerifiedSibling(bad[0], bad[1], bad[2]); err == nil {
			t.Errorf("accepted %v", bad)
		}
	}
	if err := os.Chmod(path, 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := VerifiedSibling(exe, "verd-judge", sum); err == nil {
		t.Fatal("accepted non-executable")
	}
}
