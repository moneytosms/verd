package main

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"
)

// One local, stdio-only language server per active file. Never forward
// server commands, workspace edits, URI opens, or HTML to the WebView.
type languageServer struct {
	path, uri, language, source string
	version, id                 int
	out                         *bufio.Reader
	in                          io.WriteCloser
	writeMu                     sync.Mutex
	kill                        context.CancelFunc
	ended                       chan struct{}
}

func uriOf(file string) string { return (&url.URL{Scheme: "file", Path: file}).String() }

func languageFor(path string) string {
	switch filepath.Ext(path) {
	case ".cpp", ".cc", ".cxx":
		return "cpp"
	case ".c":
		return "c"
	case ".py":
		return "python"
	}
	return ""
}

// Discard relative PATH entries and tools in the workspace (including aliases).
func toolPath(path string) string {
	root, _ := filepath.EvalSymlinks(filepath.Dir(filepath.Dir(filepath.Dir(path))))
	var dirs []string
	for _, dir := range filepath.SplitList(os.Getenv("PATH")) {
		if !filepath.IsAbs(dir) {
			continue
		}
		real, err := filepath.EvalSymlinks(dir)
		if err != nil || inside(root, real) {
			continue
		}
		dirs = append(dirs, real)
	}
	return strings.Join(dirs, ":")
}
func inside(root, path string) bool {
	rel, err := filepath.Rel(root, path)
	return err == nil && filepath.IsLocal(rel)
}
func installedLanguageTool(lang, path string) (string, []string, error) {
	exe, args, err := managedLanguageTool(lang, path)
	if exe != "" || err != nil {
		return exe, args, err
	}
	name := "clangd"
	if lang == "python" {
		name = "pyright-langserver"
		args = []string{"--stdio"}
	}
	root, _ := filepath.EvalSymlinks(filepath.Dir(filepath.Dir(filepath.Dir(path))))
	for _, dir := range filepath.SplitList(toolPath(path)) {
		real, e := filepath.EvalSymlinks(filepath.Join(dir, name))
		if e != nil || inside(root, real) {
			continue
		}
		if info, e := os.Stat(real); e == nil && info.Mode().IsRegular() && info.Mode().Perm()&0111 != 0 {
			return real, args, nil
		}
	}
	return "", nil, fmt.Errorf("%s not found. Install it on PATH and restart Verd, or turn off code intelligence in Settings.", name)
}

func launchLanguageServer(parent context.Context, path string) (*languageServer, error) {
	lang := languageFor(path)
	exe, args, err := installedLanguageTool(lang, path)
	if err != nil {
		return nil, err
	}
	if !filepath.IsAbs(exe) {
		return nil, errors.New("language server must be an absolute executable")
	}
	private, err := os.MkdirTemp("", "verd-language-")
	if err != nil {
		return nil, err
	}
	if args == nil && lang != "python" {
		// Use fallback flags via initialization, not compiler plugins or commands
		// pulled from the source directory.
		args = []string{"--log=error", "--background-index=false", "--enable-config=false", "--header-insertion=never", "--limit-results=48", "--compile-commands-dir=" + private}
	}
	ctx, kill := context.WithCancel(parent)
	cmd := exec.CommandContext(ctx, exe, args...)
	cmd.Env = []string{"PATH=" + toolPath(path), "HOME=" + private, "TMPDIR=" + private, "LANG=C.UTF-8"}
	cmd.Dir = private
	cmd.WaitDelay = time.Second
	in, err := cmd.StdinPipe()
	if err == nil {
		var out io.ReadCloser
		out, err = cmd.StdoutPipe()
		if err == nil {
			err = cmd.Start()
		}
		if err == nil {
			s := &languageServer{path: path, language: lang, uri: uriOf(path), out: bufio.NewReader(out), in: in, kill: kill, ended: make(chan struct{})}
			go func() { _ = cmd.Wait(); kill(); _ = os.RemoveAll(private); close(s.ended) }()
			return s, nil
		}
		_ = in.Close()
		if out != nil {
			_ = out.Close()
		}
	}
	kill()
	_ = os.RemoveAll(private)
	return nil, errors.New("language server could not start")
}

func (s *languageServer) send(v payload) error {
	v["jsonrpc"] = "2.0"
	data, err := json.Marshal(v)
	if err != nil || len(data) > 2<<20 {
		return errors.New("language request too large")
	}
	s.writeMu.Lock()
	defer s.writeMu.Unlock()
	if _, err = fmt.Fprintf(s.in, "Content-Length: %d\r\n\r\n", len(data)); err != nil {
		return err
	}
	_, err = s.in.Write(data)
	return err
}

type lspFrame struct {
	ID     json.RawMessage     `json:"id"`
	Method string              `json:"method"`
	Result json.RawMessage     `json:"result"`
	Error  *struct{ Code int } `json:"error"`
}

func readFrame(rd *bufio.Reader) (msg lspFrame, err error) {
	length := -1
	for i := 0; ; i++ {
		if i > 12 {
			return msg, errors.New("too many language headers")
		}
		line, e := rd.ReadSlice('\n')
		if e != nil {
			return msg, e
		}
		if bytes.Equal(line, []byte("\r\n")) {
			break
		}
		key, value, _ := strings.Cut(string(line), ":")
		if strings.EqualFold(key, "Content-Length") {
			if length != -1 {
				return msg, errors.New("duplicate length")
			}
			length, e = strconv.Atoi(strings.TrimSpace(value))
			if e != nil || length < 1 || length > 4<<20 {
				return msg, errors.New("bad language frame size")
			}
		}
	}
	if length <= 0 {
		return msg, errors.New("missing language frame size")
	}
	data := make([]byte, length)
	if _, err = io.ReadFull(rd, data); err == nil {
		err = json.Unmarshal(data, &msg)
	}
	return msg, err
}

func (s *languageServer) call(ctx context.Context, method string, params payload) (json.RawMessage, error) {
	s.id++
	id := s.id
	if err := s.send(payload{"id": id, "method": method, "params": params}); err != nil {
		return nil, err
	}
	// Let the server drain its response before reusing the stream, even when
	// a new keystroke cancels this request. A separate hard timeout kills stalls.
	stop := context.AfterFunc(ctx, func() { _ = s.send(payload{"method": "$/cancelRequest", "params": payload{"id": id}}) })
	defer stop()
	for i := 0; i < 256; i++ {
		frame, err := readFrame(s.out)
		if err != nil {
			return nil, err
		}
		if frame.Method != "" {
			if len(frame.ID) > 0 {
				if err = s.send(payload{"id": frame.ID, "error": payload{"code": -32601, "message": "Unsupported client method"}}); err != nil {
					return nil, err
				}
			}
			continue
		}
		if string(frame.ID) != strconv.Itoa(id) {
			continue
		}
		if frame.Error != nil {
			if ctx.Err() != nil {
				return nil, ctx.Err()
			}
			return nil, errors.New("language server rejected request")
		}
		return frame.Result, nil
	}
	return nil, errors.New("language server sent too many messages")
}

func (s *languageServer) syncSource(source string) error {
	if s.version == 0 {
		flags := []string{"-std=c++20"}
		if s.language == "c" {
			flags = []string{"-std=c11"}
		}
		if _, err := s.call(context.Background(), "initialize", payload{
			"processId": os.Getpid(), "rootUri": uriOf(filepath.Dir(s.path)),
			"initializationOptions": payload{"fallbackFlags": flags},
			"capabilities": payload{"general": payload{"positionEncodings": []string{"utf-16"}}, "textDocument": payload{
				"hover":         payload{"contentFormat": []string{"plaintext"}},
				"signatureHelp": payload{"signatureInformation": payload{"documentationFormat": []string{"plaintext"}}},
				"completion":    payload{"completionItem": payload{"snippetSupport": false, "documentationFormat": []string{"plaintext"}}},
			}},
		}); err != nil {
			return err
		}
		if err := s.send(payload{"method": "initialized", "params": payload{}}); err != nil {
			return err
		}
		s.version = 1
		s.source = source
		return s.send(payload{"method": "textDocument/didOpen", "params": payload{"textDocument": payload{"uri": s.uri, "languageId": s.language, "version": s.version, "text": source}}})
	}
	if source == s.source {
		return nil
	}
	s.version++
	s.source = source
	return s.send(payload{"method": "textDocument/didChange", "params": payload{
		"textDocument":   payload{"uri": s.uri, "version": s.version},
		"contentChanges": []payload{{"text": source}},
	}})
}
