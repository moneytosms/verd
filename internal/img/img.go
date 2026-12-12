// Package img fetches statement images and draws them in the terminal: as Kitty graphics
// (Unicode placeholders, so they scroll and clip like text) where the terminal supports that, and
// as half-block characters everywhere else.
package img

import (
	"bytes"
	"crypto/sha256"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"errors"
	"fmt"
	"image"
	"image/color"
	_ "image/gif"
	_ "image/jpeg"
	"image/png"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/charmbracelet/x/ansi/kitty"
)

// Mode is how images are drawn.
type Mode int

const (
	Off    Mode = iota // links only
	Blocks             // half-block characters: any terminal with colors
	Kitty              // Kitty graphics protocol with Unicode placeholders
)

// Resolve turns the images setting (auto, kitty, blocks, off) into a Mode. auto picks Kitty for
// kitty and Ghostty (the terminals that implement Unicode placeholders), and blocks elsewhere,
// including inside tmux and zellij, which would need graphics passthrough.
func Resolve(setting string, getenv func(string) string) Mode {
	switch setting {
	case "off":
		return Off
	case "blocks":
		return Blocks
	case "kitty":
		return Kitty
	}
	if getenv("TMUX") != "" || getenv("ZELLIJ") != "" || getenv("STY") != "" {
		return Blocks
	}
	term, prog := getenv("TERM"), getenv("TERM_PROGRAM")
	if term == "xterm-kitty" || term == "xterm-ghostty" || getenv("KITTY_WINDOW_ID") != "" ||
		strings.EqualFold(prog, "ghostty") || getenv("GHOSTTY_RESOURCES_DIR") != "" {
		return Kitty
	}
	return Blocks
}

// maxBytes bounds a download; statement images are small.
const maxBytes = 10 << 20

// Fetch downloads an image (cached on disk under dir) and decodes it.
func Fetch(addr, dir string) (image.Image, error) {
	if err := allowed(addr); err != nil {
		return nil, err
	}
	sum := sha256.Sum256([]byte(addr))
	file := filepath.Join(dir, hex.EncodeToString(sum[:]))
	data, err := os.ReadFile(file)
	if err != nil {
		req, _ := http.NewRequest("GET", addr, nil)
		req.Header.Set("User-Agent", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36")
		req.Header.Set("Accept", "image/png,image/jpeg,image/gif,image/*;q=0.8")
		if h := hostOf(addr); strings.HasSuffix(h, "codeforces.com") || strings.HasSuffix(h, "cses.fi") {
			req.Header.Set("Referer", "https://"+h+"/") // the judges' CDNs can refuse hotlinking
		}
		resp, err := newClient().Do(req)
		if err != nil {
			return nil, err
		}
		defer resp.Body.Close()
		if resp.StatusCode != 200 {
			return nil, fmt.Errorf("image: HTTP %d", resp.StatusCode)
		}
		if data, err = io.ReadAll(io.LimitReader(resp.Body, maxBytes)); err != nil {
			return nil, err
		}
		if os.MkdirAll(dir, 0o755) == nil {
			os.WriteFile(file, data, 0o644) // a cache miss next time is fine
		}
	}
	cfg, _, err := image.DecodeConfig(bytes.NewReader(data)) // size first: a small file can claim a huge picture
	if err != nil {
		return nil, err
	}
	if cfg.Width <= 0 || cfg.Height <= 0 || cfg.Width*cfg.Height > maxPixels {
		return nil, fmt.Errorf("image is %dx%d, too large", cfg.Width, cfg.Height)
	}
	m, _, err := image.Decode(bytes.NewReader(data))
	return m, err
}

// maxPixels bounds a decoded picture (16 megapixels).
const maxPixels = 16 << 20

// allowed accepts https addresses only. Any public host is fine (authors host statement images on
// imgur and the like); what must not happen is a statement steering verd at a private address, so
// the connection itself refuses those (see publicOnly).
func allowed(raw string) error {
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "https" || u.Hostname() == "" {
		return errors.New("only https images are fetched")
	}
	return nil
}

// special are address ranges that are global-unicast by the Go definition but are not the public
// internet (IANA special-purpose registry): shared/CGNAT space, benchmarking, protocol assignments,
// documentation, reserved, and the IPv6 transition ranges that can embed a private IPv4 address.
var special = func() []netip.Prefix {
	var out []netip.Prefix
	for _, p := range []string{"0.0.0.0/8", "::/8", "::ffff:0:0/96", "100.64.0.0/10", "192.0.0.0/24", "192.0.2.0/24", "192.88.99.0/24", "198.18.0.0/15",
		"198.51.100.0/24", "203.0.113.0/24", "240.0.0.0/4", "64:ff9b::/96", "64:ff9b:1::/48", "100::/64", "2001::/23",
		"2001:db8::/32", "2002::/16", "fc00::/7", "fec0::/10"} {
		out = append(out, netip.MustParsePrefix(p))
	}
	return out
}()

// publicOnly is a dialer control that allows only addresses on the public internet: global unicast,
// not private, and outside every special-purpose range. It checks the address actually dialled, so
// DNS tricks and redirects cannot get past it.
func publicOnly(_, address string, _ syscall.RawConn) error {
	ap, err := netip.ParseAddrPort(address)
	if err != nil {
		return err
	}
	ip := ap.Addr().Unmap() // ::ffff:10.0.0.1 is 10.0.0.1
	if !ip.IsGlobalUnicast() || ip.IsPrivate() || ip.IsLoopback() {
		return fmt.Errorf("refusing non-public address %s", ip)
	}
	for _, p := range special {
		if p.Contains(ip) {
			return fmt.Errorf("refusing special-purpose address %s", ip)
		}
	}
	return nil
}

func newClient() *http.Client {
	d := &net.Dialer{Timeout: 10 * time.Second, Control: publicOnly}
	return &http.Client{
		Timeout:   15 * time.Second,
		Transport: &http.Transport{DialContext: d.DialContext, TLSHandshakeTimeout: 10 * time.Second},
		CheckRedirect: func(r *http.Request, via []*http.Request) error {
			if len(via) > 5 {
				return errors.New("too many redirects")
			}
			return allowed(r.URL.String())
		},
	}
}

// Fit is the cell size of an image of w x h pixels: at most maxCols x maxRows, keeping the shape
// (a cell is about twice as tall as wide) and never upscaling past about 8 pixels per column.
func Fit(w, h, maxCols, maxRows int) (cols, rows int) {
	if w <= 0 || h <= 0 || maxCols < 1 || maxRows < 1 {
		return 1, 1
	}
	cols = min(maxCols, max(1, (w+7)/8))
	rows = max(1, (cols*h+w)/(2*w)) // rounded
	if rows > maxRows {
		rows = maxRows
		cols = max(1, min(maxCols, rows*2*w/h))
	}
	return cols, rows
}

// Scale resamples src to w x h by averaging, flattening transparency onto white (statement
// diagrams are drawn for a white page).
func Scale(src image.Image, w, h int) *image.RGBA {
	b := src.Bounds()
	out := image.NewRGBA(image.Rect(0, 0, w, h))
	sw, sh := b.Dx(), b.Dy()
	// Standard Go decoders implement RGBA64Image. Avoid boxing a color.Color
	// for every source pixel, retaining At for third-party image types.
	fast, _ := src.(image.RGBA64Image)
	for y := 0; y < h; y++ {
		y0, y1 := y*sh/h, max(y*sh/h+1, (y+1)*sh/h)
		for x := 0; x < w; x++ {
			x0, x1 := x*sw/w, max(x*sw/w+1, (x+1)*sw/w)
			var r, g, bl, n uint64
			for yy := y0; yy < y1; yy++ {
				for xx := x0; xx < x1; xx++ {
					var cr, cg, cb, ca uint32
					if fast != nil {
						cr, cg, cb, ca = fast.RGBA64At(b.Min.X+xx, b.Min.Y+yy).RGBA()
					} else {
						cr, cg, cb, ca = src.At(b.Min.X+xx, b.Min.Y+yy).RGBA()
					}
					r, g, bl, n = r+uint64(cr)+uint64(0xffff-ca), g+uint64(cg)+uint64(0xffff-ca), bl+uint64(cb)+uint64(0xffff-ca), n+1
				}
			}
			out.SetRGBA(x, y, color.RGBA{uint8(r / n >> 8), uint8(g / n >> 8), uint8(bl / n >> 8), 255})
		}
	}
	return out
}

// BlockLines draws src in cols x rows cells, two pixel rows per cell: the upper half block with the
// top pixel as foreground and the bottom pixel as background.
func BlockLines(src image.Image, cols, rows int) []string {
	px := Scale(src, cols, rows*2)
	lines := make([]string, rows)
	for r := 0; r < rows; r++ {
		var sb strings.Builder
		for c := 0; c < cols; c++ {
			t, b := px.RGBAAt(c, r*2), px.RGBAAt(c, r*2+1)
			fmt.Fprintf(&sb, "\x1b[38;2;%d;%d;%d;48;2;%d;%d;%dm▀", t.R, t.G, t.B, b.R, b.G, b.B)
		}
		sb.WriteString("\x1b[0m")
		lines[r] = sb.String()
	}
	return lines
}

// ID is the Kitty image number for a URL (24 bits, so it fits a placeholder's foreground colour).
func ID(url string) uint32 {
	sum := sha256.Sum256([]byte(url))
	return max(1, binary.BigEndian.Uint32(sum[:4])&0xFFFFFF)
}

// Transmit is the escape sequence that uploads src to the terminal as image id (not shown yet).
// q=2 silences the terminal's replies, which would otherwise arrive as typed input.
func Transmit(id uint32, src image.Image) string {
	b := src.Bounds()
	w, h := b.Dx(), b.Dy()
	if w > 1000 {
		w, h = 1000, max(1, h*1000/w)
	}
	var buf bytes.Buffer
	png.Encode(&buf, Scale(src, w, h))
	data := base64.StdEncoding.EncodeToString(buf.Bytes())
	var sb strings.Builder
	for first := true; len(data) > 0; first = false {
		n := min(4096, len(data))
		more := 0
		if n < len(data) {
			more = 1
		}
		if first {
			fmt.Fprintf(&sb, "\x1b_Ga=t,f=100,t=d,i=%d,q=2,m=%d;%s\x1b\\", id, more, data[:n])
		} else {
			fmt.Fprintf(&sb, "\x1b_Gm=%d,q=2;%s\x1b\\", more, data[:n])
		}
		data = data[n:]
	}
	return sb.String()
}

// Place is the escape sequence that makes image id a virtual placement of cols x rows cells,
// which the placeholder characters from Placeholders then show.
func Place(id uint32, cols, rows int) string {
	return fmt.Sprintf("\x1b_Ga=p,U=1,i=%d,c=%d,r=%d,q=2\x1b\\", id, cols, rows)
}

// Placeholders are the text lines that show image id: each cell is U+10EEEE plus the row and
// column marks, coloured with the image number.
func Placeholders(id uint32, cols, rows int) []string {
	fg := fmt.Sprintf("\x1b[38;2;%d;%d;%dm", id>>16&0xFF, id>>8&0xFF, id&0xFF)
	lines := make([]string, rows)
	for r := range lines {
		var sb strings.Builder
		sb.WriteString(fg)
		for c := 0; c < cols; c++ {
			sb.WriteRune(0x10EEEE)
			sb.WriteRune(kitty.Diacritic(r))
			sb.WriteRune(kitty.Diacritic(c))
		}
		sb.WriteString("\x1b[39m")
		lines[r] = sb.String()
	}
	return lines
}

func hostOf(addr string) string {
	u, err := url.Parse(addr)
	if err != nil {
		return ""
	}
	return strings.ToLower(u.Hostname())
}
