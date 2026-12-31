// Package practice implements Verd's local learning loop. A lesson is an
// ordinary workspace file, but deliberately has no remote contest or judge.
package practice

import (
	"errors"
	"fmt"
	"html"
	"os"
	"path/filepath"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/workspace"
)

const (
	LessonID        = "0First"
	LessonName      = "One more table"
	LessonStatement = "Your club has n participants. Each table seats exactly k people, except the last table may have empty seats. Print the fewest tables needed. Read two integers n and k on one line (1 to 1,000,000 each). Example: 7 3 needs 3 tables. The starter uses whole-number division. Run it, then fix the case where someone is left standing."
)

func IsLesson(contest int, index string) bool { return contest == 0 && index == "First" }

func LessonDetail() *scrape.Detail {
	return &scrape.Detail{
		Statement:   "<div class=\"problem-statement\"><p>" + html.EscapeString(LessonStatement) + "</p></div>",
		TimeLimitMS: 2000, MemoryLimitMB: 256,
		Samples: []scrape.Sample{{Input: "6 3\n", Output: "2\n"}, {Input: "7 3\n", Output: "3\n"}, {Input: "1 10\n", Output: "1\n"}},
	}
}

type Lesson struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Statement string `json:"statement"`
	Path      string `json:"path"`
	Lang      string `json:"lang"`
	Created   bool   `json:"created"`
}

var starters = map[string]string{
	"cpp": `#include <iostream>

int main() {
    int n, k;
    std::cin >> n >> k;
    // TODO: what happens when n is not a multiple of k?
    std::cout << n / k << '\n';
}
`,
	"python": `# Reads two numbers from one line
n, k = map(int, input().split())
# TODO: what happens when n is not a multiple of k?
# (// divides and drops the remainder)
print(n // k)
`,
	"c": `#include <stdio.h>

int main(void) {
    int n, k;
    if (scanf("%d%d", &n, &k) != 2) return 1;
    // TODO: what happens when n is not a multiple of k?
    printf("%d\n", n / k);
    return 0;
}
`,
}

// Start makes only missing files. Keep edits, custom cases and earlier answers
// intact when the user comes back to the lesson or changes language.
func Start(cfg config.Config, lang string) (Lesson, error) {
	if lang == "" {
		lang = cfg.CLIDefaultLang()
	}
	l, ok := cfg.Lang[lang]
	if !ok || starters[lang] == "" || l.Ext == "" || filepath.Base(l.Ext) != l.Ext {
		return Lesson{}, fmt.Errorf("choose a configured tutorial language: cpp, c or python")
	}
	ws := workspace.New(cfg.Workspace)
	if err := os.MkdirAll(ws.Root, 0755); err != nil {
		return Lesson{}, err
	}
	root, err := os.OpenRoot(ws.Root)
	if err != nil {
		return Lesson{}, err
	}
	defer root.Close()
	const dir = "0/First/"
	if err := root.MkdirAll(dir+"tests", 0755); err != nil {
		return Lesson{}, err
	}
	main := dir + "main." + l.Ext
	files := map[string]string{dir + "README.md": "# " + LessonName + "\n\n" + LessonStatement + "\n"}
	for i, s := range LessonDetail().Samples {
		base := fmt.Sprintf("%stests/sample-%d.", dir, i+1)
		files[base+"in"], files[base+"ans"] = s.Input, s.Output
	}
	for name, text := range files {
		if _, err := createMissing(root, name, text); err != nil {
			return Lesson{}, err
		}
	}
	created, err := createMissing(root, main, starters[lang])
	if err != nil {
		return Lesson{}, err
	}
	return Lesson{ID: LessonID, Name: LessonName, Statement: LessonStatement, Lang: lang, Path: filepath.Join(ws.Root, main), Created: created}, nil
}

func createMissing(root *os.Root, name, text string) (bool, error) {
	f, err := root.OpenFile(name, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0644)
	if errors.Is(err, os.ErrExist) {
		info, e := root.Lstat(name)
		if e != nil {
			return false, e
		}
		if !info.Mode().IsRegular() {
			return false, fmt.Errorf("%s: expected a regular file", name)
		}
		return false, nil
	}
	if err != nil {
		return false, err
	}
	_, err = f.WriteString(text)
	return true, errors.Join(err, f.Close())
}
