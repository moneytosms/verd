package tui

import (
	"image"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	tea "charm.land/bubbletea/v2"
	xansi "github.com/charmbracelet/x/ansi"
	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/img"
	"github.com/moneytosms/verd/internal/scrape"
)

var imgToken = regexp.MustCompile(`VERDIMG(\d+)Z`)

// imagesMsg is one statement image, fetched (or not: m == nil).
type imagesMsg struct {
	p        cf.Problem
	url      string
	m        image.Image
	err      error  // why it could not be loaded
	transmit string // Kitty PNG encoded off the update loop
}

type blockFrame struct {
	size  image.Point
	lines []string
}

// Keep large decoded images and block strings only for this statement. Fetch
// still uses the disk cache; a previously failed image can retry on reload.
func (m *Model) resetDiagrams() {
	m.diagram = nil
	m.imgs, m.imgErr, m.imgBlocks = nil, nil, nil
	m.imgSent = map[string]image.Point{}
}

// imgMode is how images are drawn, from the images setting and the terminal.
func (m Model) imgMode() img.Mode { return img.Resolve(m.setting("images"), os.Getenv) }

// fetchImages downloads the statement's images that are not loaded yet, one command each.
func (m Model) fetchImages() []tea.Cmd {
	if m.detail == nil || m.open == nil || m.imgMode() == img.Off {
		return nil
	}
	fetch := m.deps.FetchImage
	if fetch == nil {
		dir := filepath.Join(config.CacheDir(), "images")
		fetch = func(u string) (image.Image, error) { return img.Fetch(u, dir) }
	}
	var cmds []tea.Cmd
	p := *m.open
	mode := m.imgMode()
	seen := map[string]bool{}
	for _, u := range scrape.ImageURLs(m.detail.Statement) {
		if _, tried := m.imgs[u]; tried || u == "" || seen[u] {
			continue
		}
		seen[u] = true
		cmds = append(cmds, func() tea.Msg {
			pic, err := fetch(u)
			if err != nil {
				pic = nil
			}
			msg := imagesMsg{p: p, url: u, m: pic, err: err}
			if pic != nil && mode == img.Kitty {
				msg.transmit = img.Transmit(img.ID(u), pic)
			}
			return msg
		})
	}
	return cmds
}

// onImages stores a fetched image and redraws the statement with it.
func (m Model) onImages(msg imagesMsg) Model {
	if m.open == nil || m.open.ContestID != msg.p.ContestID || m.open.Index != msg.p.Index {
		return m
	}
	if m.imgs == nil {
		m.imgs = map[string]image.Image{}
	}
	m.imgs[msg.url] = msg.m
	delete(m.imgErr, msg.url)
	if msg.err != nil {
		if m.imgErr == nil {
			m.imgErr = map[string]string{}
		}
		m.imgErr[msg.url] = clean(msg.err.Error())
	}
	delete(m.imgBlocks, msg.url)
	if msg.transmit != "" && m.imgMode() == img.Kitty {
		if m.imgSent == nil {
			m.imgSent = map[string]image.Point{}
		}
		m.rawOut += msg.transmit
		m.imgSent[msg.url] = image.Point{}
	}
	return m.rerender()
}

// rerender draws the open statement again at its current width.
func (m Model) rerender() Model {
	if m.detail == nil || m.bodyW == 0 {
		return m
	}
	if body, err := scrape.Render(m.detail.Statement, m.bodyW, m.styles().Glamour, m.readingOptions()); err == nil {
		m = m.setBody(body, m.bodyW)
	}
	return m
}

// setBody makes body (rendered at width w) the shown statement, with its images drawn in.
func (m Model) setBody(body string, w int) Model {
	m.imgPaneH = 0
	if strings.Contains(body, "VERDIMG") {
		m.imgPaneH = m.paneHeight()
		if m.imgBlocks == nil {
			m.imgBlocks = map[string]blockFrame{}
		}
	}
	lines, raw := m.withImages(strings.Split(body, "\n"), w)
	m.body, m.bodyW, m.bodyPal = lines, w, m.resolvedPalette()
	m.rawOut += raw
	return m
}

// withImages replaces each image token line with the picture (or "[image]" while it is not there),
// and returns the terminal commands the pictures need (Kitty uploads and placements).
func (m Model) withImages(lines []string, w int) ([]string, string) {
	if m.detail == nil || !strings.Contains(strings.Join(lines, "\n"), "VERDIMG") {
		return lines, ""
	}
	urls := scrape.ImageURLs(m.detail.Statement)
	mode := m.imgMode()
	if m.imgSent == nil {
		m.imgSent = map[string]image.Point{}
	}
	var out []string
	var raw strings.Builder
	for _, l := range lines {
		plain := xansi.Strip(l)
		tm := imgToken.FindStringSubmatch(plain)
		if tm == nil {
			out = append(out, l)
			continue
		}
		picLines, cmds := m.imageLines(plain, tm, urls, mode, w)
		out = append(out, picLines...)
		raw.WriteString(cmds)
	}
	return out, raw.String()
}

// imageLines draws one image token line: the picture in its place, or a note while it is not
// loaded. It also returns the terminal commands the picture needs.
func (m Model) imageLines(plain string, tm, urls []string, mode img.Mode, w int) ([]string, string) {
	i, err := strconv.Atoi(tm[1])
	if err != nil || i >= len(urls) {
		return []string{plain}, ""
	}
	var pic image.Image
	if mode != img.Off {
		pic = m.imgs[urls[i]]
	}
	if pic == nil {
		note := "[image]"
		if m.imgErr[urls[i]] != "" {
			note += " (could not load: " + m.imgErr[urls[i]] + ")"
		}
		return []string{strings.Replace(plain, tm[0], note, 1)}, ""
	}
	margin := len(plain) - len(strings.TrimLeft(plain, " "))
	b := pic.Bounds()
	cols, rows := img.DiagramSize(mode, b.Dx(), b.Dy(), max(1, w-margin-2), max(6, m.paneHeight()-4))
	size := image.Pt(cols, rows)
	var raw strings.Builder
	var rowsText []string
	if mode == img.Kitty {
		id := img.ID(urls[i])
		prev, sent := m.imgSent[urls[i]]
		if !sent { // switching from blocks to Kitty after the fetch
			raw.WriteString(img.Transmit(id, pic))
		}
		if prev != size {
			raw.WriteString(img.Place(id, cols, rows))
			m.imgSent[urls[i]] = size
		}
		rowsText = img.Placeholders(id, cols, rows)
	} else {
		frame := m.imgBlocks[urls[i]]
		if frame.size != size {
			frame = blockFrame{size, img.BlockLines(pic, cols, rows)}
			if m.imgBlocks != nil {
				m.imgBlocks[urls[i]] = frame
			}
		}
		rowsText = frame.lines
	}
	pad := strings.Repeat(" ", margin)
	out := []string{""}
	for _, r := range rowsText {
		out = append(out, pad+r)
	}
	hint := m.kx("{problem.diagram} inspect diagram")
	return append(out, m.styles().Dim.Render(pad+xansi.Truncate(hint, max(1, w-margin), ""))), raw.String()
}

// scrimText is a line with colours removed for the dimmed background of a modal; picture cells
// become spaces (without their colour they would show as unknown characters).
func scrimText(l string) string {
	s := xansi.Strip(l)
	if !strings.ContainsRune(s, 0x10EEEE) {
		return s
	}
	var sb strings.Builder
	for _, r := range s {
		switch {
		case r == 0x10EEEE:
			sb.WriteByte(' ')
		case r >= 0x300 && r <= 0x36F: // the row and column marks
		default:
			sb.WriteRune(r)
		}
	}
	return sb.String()
}
