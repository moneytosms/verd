package main

import (
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

// The whole site must build, and every internal link and anchor must resolve.
func TestSiteBuildsWithoutBrokenLinks(t *testing.T) {
	wd, _ := os.Getwd()
	if err := os.Chdir("../.."); err != nil { // build reads site/ and docs/ relative to the repo root
		t.Fatal(err)
	}
	defer os.Chdir(wd)
	out := t.TempDir()
	if err := build(out); err != nil {
		t.Fatal(err)
	}
	checkPagesExist(t, out)
	ids, pages := collectPages(out)
	for page, body := range pages {
		for _, m := range attrRe.FindAllStringSubmatch(body, -1) {
			checkLink(t, out, page, m[1], ids)
		}
	}
}

var (
	attrRe = regexp.MustCompile(`(?:href|src|poster)="([^"]*)"`)
	idRe   = regexp.MustCompile(`id="([^"]+)"`)
)

func checkPagesExist(t *testing.T, out string) {
	for _, f := range []string{"index.html", "install.html", "usage.html", "guide/index.html", "guide/start.html", "guide/desktop.html", "guide/companion.html", "guide/troubleshooting.html", "docs/index.html", "docs/contests.html", "docs/editorials.html", "docs/practice.html", "docs/next-release.html", "docs/cli-api.html"} {
		if _, err := os.Stat(filepath.Join(out, f)); err != nil {
			t.Errorf("missing page %s", f)
		}
	}
}

// collectPages reads every built page and the ids it defines.
func collectPages(out string) (ids map[string]map[string]bool, pages map[string]string) {
	ids = map[string]map[string]bool{}
	pages = map[string]string{}
	filepath.WalkDir(out, func(p string, d fs.DirEntry, err error) error {
		if err == nil && strings.HasSuffix(p, ".html") {
			b, _ := os.ReadFile(p)
			pages[p] = string(b)
			ids[p] = map[string]bool{}
			for _, m := range idRe.FindAllStringSubmatch(string(b), -1) {
				ids[p][m[1]] = true
			}
		}
		return nil
	})
	return ids, pages
}

// checkLink checks one href or src found on page: the file exists and any anchor is defined.
func checkLink(t *testing.T, out, page, link string, ids map[string]map[string]bool) {
	if link == "" || strings.Contains(link, "://") || strings.HasPrefix(link, "mailto:") || strings.HasPrefix(link, "data:") || strings.HasPrefix(link, "javascript:") {
		return
	}
	path, frag, _ := strings.Cut(link, "#")
	target := page
	if path != "" {
		target = filepath.Join(filepath.Dir(page), path)
	}
	if st, err := os.Stat(target); err != nil || st.IsDir() {
		t.Errorf("%s: broken link %q", strings.TrimPrefix(page, out), link)
		return
	}
	if frag != "" && strings.HasSuffix(target, ".html") && !ids[target][frag] {
		t.Errorf("%s: link %q has no anchor #%s", strings.TrimPrefix(page, out), link, frag)
	}
}

func TestFixLinkMapsGuideAndDocs(t *testing.T) {
	for _, c := range []struct{ in, section, want string }{
		{"../config.md", "guide", "../docs/config.html"},
		{"../install.md", "guide", "../install.html"},
		{"./stress.md", "guide", "stress.html"},
		{"./guide/start.md", "", "../guide/start.html"},
		{"./keys.md", "", "keys.html"},
		{"https://example.com/x.md", "guide", "https://example.com/x.md"},
	} {
		if got := fixLink(c.in, c.section); got != c.want {
			t.Errorf("fixLink(%q, %q) = %q, want %q", c.in, c.section, got, c.want)
		}
	}
}

// Inactive gallery views are resolved in JS, so the general link checker
// cannot see their PNG paths.
func TestGalleryCaptures(t *testing.T) {
	html, err := os.ReadFile("../content/index.html")
	if err != nil {
		t.Fatal(err)
	}
	views := regexp.MustCompile(`data-view="([^"]+)"`).FindAllStringSubmatch(string(html), -1)
	if len(views) == 0 {
		t.Fatal("missing gallery views")
	}
	for _, view := range views {
		file := filepath.Join("../assets", view[1]+".png")
		if info, err := os.Stat(file); err != nil || info.Size() == 0 {
			t.Errorf("missing capture: %s", file)
		}
	}
}
