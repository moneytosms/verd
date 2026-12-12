package img

import (
	"crypto/sha256"
	"fmt"
	"image"
	"image/png"
	"io"
	"net/url"
	"os"
	"path/filepath"
)

// PlaceRegion uses the uploaded image's pixel coordinates, not the source
// pixels (a very large source may have been reduced for the terminal).
// Reusing placement 1 lets the inspector pan without retransmitting a PNG.
func PlaceRegion(id uint32, bounds, region image.Rectangle, cols, rows int) string {
	w, h := uploadSize(bounds.Dx(), bounds.Dy())
	r := region.Sub(bounds.Min)
	x, y := r.Min.X*w/bounds.Dx(), r.Min.Y*h/bounds.Dy()
	right, bottom := (r.Max.X*w+bounds.Dx()-1)/bounds.Dx(), (r.Max.Y*h+bounds.Dy()-1)/bounds.Dy()
	return fmt.Sprintf("\x1b_Ga=p,U=1,i=%d,p=1,x=%d,y=%d,w=%d,h=%d,c=%d,r=%d,q=2\x1b\\", id, x, y, right-x, bottom-y, cols, rows)
}

// PreviewURL writes only decoded pixels, never the original response or an
// author-supplied filename. The opener receives a local file URI. Two opens
// of the same raster replace the same private preview, rather than growing
// an unbounded sequence of temporary files.
func PreviewURL(dir string, pic image.Image) (string, error) {
	dir, err := filepath.Abs(dir)
	if err != nil {
		return "", err
	}
	if err = os.MkdirAll(dir, 0700); err != nil {
		return "", err
	}
	info, err := os.Lstat(dir)
	if err != nil {
		return "", err
	}
	if !info.IsDir() || info.Mode().Perm()&0077 != 0 {
		return "", fmt.Errorf("diagram preview directory must be private")
	}
	f, err := os.CreateTemp(dir, ".diagram-*")
	if err != nil {
		return "", err
	}
	defer os.Remove(f.Name())
	hash := sha256.New()
	enc := png.Encoder{CompressionLevel: png.BestSpeed}
	err = enc.Encode(io.MultiWriter(f, hash), pic)
	closeErr := f.Close()
	if err != nil {
		return "", err
	}
	if closeErr != nil {
		return "", closeErr
	}
	path := filepath.Join(dir, fmt.Sprintf("%x.png", hash.Sum(nil)))
	if err = os.Rename(f.Name(), path); err != nil {
		return "", err
	}
	return (&url.URL{Scheme: "file", Path: path}).String(), nil
}
