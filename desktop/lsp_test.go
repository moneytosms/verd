package main

import (
	"bufio"
	"encoding/json"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

func TestLanguageFrames(t *testing.T) {
	for _, v := range []string{"Content-Length: 1\r\nContent-Length: 1\r\n\r\n0", "Content-Length: 5000000\r\n\r\n", "Content-Length: 0\r\n\r\n", "Content-Length: 12\r\n\r\n{}", "X:" + strings.Repeat("x", 5000)} {
		if _, err := readFrame(bufio.NewReader(strings.NewReader(v))); err == nil {
			t.Fatal("invalid frame parsed")
		}
	}
	frame, err := readFrame(bufio.NewReader(strings.NewReader("Content-Length: 8\r\n\r\n{\"id\":3}")))
	if err != nil || string(frame.ID) != "3" {
		t.Fatal(err, frame)
	}
	if validPosition("a\n🍃", 1, 1) || !validPosition("a\n🍃", 1, 2) || validPosition("abc", 0, 4) {
		t.Fatal("invalid UTF16 position")
	}
	remote := formatResult("definition", json.RawMessage(`[{"uri":"file:///etc/passwd","range":{"start":{"line":3,"character":8}}}]`), "file:///test.cpp")
	if remote["name"] != "passwd" || remote["local"] != false || remote["uri"] != nil {
		t.Fatal(remote)
	}
	r := formatResult("completion", json.RawMessage(`{"items":[{"label":"x","command":"app.quit","textEdit":{"newText":"xy"}},{"label":"evil","insertText":"a\nb"}]}`), "")
	items := r["options"].([]payload)
	if len(items) != 1 || items[0]["apply"] != "xy" || items[0]["command"] != nil {
		t.Fatal(items)
	}
}

func languageTestFile(t *testing.T, ext string) (*App, string) {
	t.Helper()
	app := isolated(t, "")
	root := t.TempDir()
	app.choose = func() (string, error) { return root, nil }
	requireResult(t, app.Request("workspace", nil))
	path := filepath.Join(root, "0", "First", "main."+ext)
	if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("not the buffer"), 0644); err != nil {
		t.Fatal(err)
	}
	r := success(payload{"id": "0First", "path": path, "lang": "cpp"})
	app.remember(r)
	app.prepare(r)
	return app, path
}

func TestLanguageRejections(t *testing.T) {
	app, path := languageTestFile(t, "cpp")
	t.Setenv("PATH", filepath.Dir(path))
	for _, bad := range [][]string{{path, "executeCommand", "x", "0", "1", "1"}, {path, "hover", "a", "-1", "1", "1"}, {path, "hover", "a", "0", "2", "1"}} {
		requireFailure(t, app.Request("intelligence", bad), "arguments")
	}
	requireFailure(t, app.Request("intelligence", []string{path, "hover", strings.Repeat("x", 1+maxIntelligenceSource), "0", "0", "1"}), "source")
	requireFailure(t, app.Request("intelligence", []string{path + ".bak", "hover", "a", "0", "1", "1"}), "file")
	requireFailure(t, app.Request("intelligence", []string{path, "hover", "a", "0", "1", "1"}), "server")
}

func TestLSPInstalled(t *testing.T) {
	if os.Getenv("VERD_REAL_LSP") != "1" {
		t.Skip("set VERD_REAL_LSP=1 with clangd and pyright-langserver available")
	}
	for _, sample := range []struct {
		ext, src, partial string
		row, col, fn      int
	}{
		{"cpp", "/// Sum two numbers\nint adder(int a, int b){return a+b;}\nint main(){return adder(2,3);}\n", "int main(){return add", 2, 19, 24},
		{"py", "# Sum\ndef adder(a: int, b: int):\n    return a+b\nvalue = adder(2,3)\n", "value = add", 3, 9, 14},
	} {
		t.Run(sample.ext, func(t *testing.T) {
			app, path := languageTestFile(t, sample.ext)
			if sample.ext == "py" && os.Getenv("VERD_TEST_PYRIGHT_INSTALL") == "1" {
				app.trustTool = func(prompt string) bool { return strings.Contains(prompt, pyrightRelease) }
				installed := requireResult(t, app.Request("languageTools", []string{"python", "pyright"}))
				if installed["changed"] != true {
					t.Fatal("managed Pyright not selected")
				}
			}
			query := func(kind, src string, col int) payload {
				r := requireResult(t, app.Request("intelligence", []string{path, kind, src, strconv.Itoa(sample.row), strconv.Itoa(col), "1"}))
				t.Log(kind, r)
				return r
			}
			if r := query("hover", sample.src, sample.col); !strings.Contains(r["text"].(string), "adder") {
				t.Fatal(r)
			}
			if r := query("definition", sample.src, sample.col); r["local"] != true || r["line"] != 1 {
				t.Fatal(r)
			}
			if r := query("signatureHelp", sample.src, sample.fn); !strings.Contains(r["text"].(string), "Parameter: ") {
				t.Fatal(r)
			}
			src := strings.Join(strings.Split(sample.src, "\n")[:sample.row], "\n") + "\n" + sample.partial
			results := query("completion", src, len(sample.partial))["options"].([]payload)
			for _, r := range results {
				if strings.HasPrefix(r["apply"].(string), "adder") {
					return
				}
			}
			t.Fatal("missing completion")
		})
	}
}
