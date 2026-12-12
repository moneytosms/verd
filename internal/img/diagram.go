package img

import (
	"bytes"
	"context"
	"errors"
	"image"
	"image/png"
	"io"
	"net/http"
	"net/url"
	"path"
	"strings"
)

// DiagramURL is deliberately narrower than the terminal's image setting.
// The privileged desktop bridge may only resolve public judge assets.
func DiagramURL(addr string) bool {
	if len(addr) > 2048 {
		return false
	}
	u, err := url.Parse(addr)
	if err != nil || u.Scheme != "https" || u.User != nil || u.RawQuery != "" || u.Fragment != "" ||
		u.Opaque != "" || u.Path == "" || path.Clean(u.Path) != u.Path || strings.ContainsAny(u.Path, "\\%?#") {
		return false
	}
	switch strings.ToLower(u.Host) {
	case "cses.fi":
		return strings.HasPrefix(u.Path, "/file/")
	case "assets.codeforces.com":
		return strings.HasPrefix(u.Path, "/images/")
	case "codeforces.com":
		return strings.HasPrefix(u.Path, "/predownloaded/") || strings.HasPrefix(u.Path, "/images/")
	case "espresso.codeforces.com", "cdn.codeforces.com":
		switch strings.ToLower(path.Ext(u.Path)) {
		case ".png", ".gif", ".jpg", ".jpeg", ".webp":
			return true
		}
	}
	return false
}

// Diagram returns a freshly encoded raster, not the origin's response bytes.
// It never sends cookies or follows a redirect outside the public asset set.
func Diagram(ctx context.Context, addr string) ([]byte, error) {
	if !DiagramURL(addr) {
		return nil, errors.New("unsupported diagram")
	}
	client := newClient()
	defer client.CloseIdleConnections()
	client.CheckRedirect = func(req *http.Request, via []*http.Request) error {
		if len(via) > 3 || !DiagramURL(req.URL.String()) {
			return errors.New("unexpected diagram redirect")
		}
		return nil
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, addr, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "image/png,image/jpeg,image/gif,image/webp")
	req.Header.Set("Referer", "https://"+req.URL.Host+"/")
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK || resp.ContentLength > maxBytes {
		return nil, errors.New("unavailable diagram")
	}
	return cleanDiagram(resp.Body)
}

const maxDiagramPNG = 5 << 20

type diagramBuffer struct{ bytes.Buffer }

func (b *diagramBuffer) Write(p []byte) (int, error) {
	if len(p) > maxDiagramPNG-b.Len() {
		return 0, errors.New("encoded diagram too large")
	}
	return b.Buffer.Write(p)
}

func cleanDiagram(r io.Reader) ([]byte, error) {
	data, err := io.ReadAll(io.LimitReader(r, maxBytes+1))
	if err != nil || len(data) > maxBytes {
		return nil, errors.New("invalid diagram size")
	}
	cfg, _, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || cfg.Width <= 0 || cfg.Height <= 0 || cfg.Width > 16384 || cfg.Height > 16384 || cfg.Width > maxPixels/cfg.Height {
		return nil, errors.New("invalid diagram dimensions")
	}
	pic, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	var b diagramBuffer
	if err = png.Encode(&b, pic); err != nil {
		return nil, err
	}
	return b.Bytes(), nil
}
