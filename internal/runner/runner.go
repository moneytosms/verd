// Package runner compiles a Solution (cached) and runs it against tests, one at a time.
package runner

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

const (
	defaultOutputCap = 64 << 20
	stderrCap        = 64 << 10
	inputCap         = 16 << 10 // bytes of the test input kept in a Result
	liveCap          = 64 << 10 // bytes of stdout tail in a live Output event
	liveEvery        = 100 * time.Millisecond
)

// Local Verdicts.
const (
	AC  = "AC"
	WA  = "WA"
	TLE = "TLE"
	RE  = "RE"
	MLE = "MLE"
	CE  = "CE"
	Unk = "??" // mode none: output shown, not judged
)

type Spec struct {
	// OnFailure receives the first failed case before its input is closed.
	// Read synchronously: Result.Input is only a preview for large cases.
	OnFailure func(Result, io.Reader)
	Solution  string // path to the source file
	Lang      config.Lang
	CacheDir  string // compiled binaries live here
	Tests     []workspace.Test

	TimeLimitMS int // the Problem's limit; 0 = unlimited
	MemoryMB    int // soft: reported and flagged MLE, not enforced; 0 = unchecked
	Multiplier  float64
	Mode        Mode
	FloatEps    float64 // default 1e-6
	OutputCap   int     // bytes of stdout kept; default 64 MB

	Only    []string // run just the tests with these names (the compile cache is reused); empty = all
	Checker []string // argv of a custom checker: Checker in out ans; exit 0 = AC (replaces the Comparison Mode)
	Live    bool     // emit Output events with the partial stdout/stderr while a test runs
}

type Result struct {
	Name     string
	Verdict  string
	TimeMS   int
	MemoryMB float64
	ExitCode int
	Mismatch *Mismatch
	Expected string
	Input    string // the test's input, cut at 16 KiB
	Output   string
	Stderr   string
	Note     string // e.g. "output limit exceeded", "killed by signal"
	Signal   string // fatal signal name, e.g. "SIGSEGV"; "" if none
	LimitMS  int    // effective time limit (with multiplier); 0 = unlimited
	Text     string // why numbers kept as text may explain a wrong answer; "" otherwise
	LimitMB  int    // memory limit; 0 = unchecked
}

// Detail is a one-line, human-readable reason for a non-AC verdict ("" for others).
func (r Result) Detail() string {
	switch r.Verdict {
	case RE:
		s := fmt.Sprintf("exit %d", r.ExitCode)
		if r.Signal != "" {
			s = "killed by " + r.Signal
		}
		if r.Note != "" && r.Note != "killed by signal" {
			s += ": " + r.Note
		}
		return s
	case TLE:
		if r.LimitMS > 0 {
			return fmt.Sprintf("time limit %d ms, ran %d ms", r.LimitMS, r.TimeMS)
		}
		return fmt.Sprintf("ran %d ms", r.TimeMS)
	case MLE:
		return fmt.Sprintf("memory limit %d MB, used %.1f MB", r.LimitMB, r.MemoryMB)
	}
	return ""
}

type EventKind int

const (
	CompileStarted EventKind = iota
	CompileFinished
	TestFinished
	Done
	Output // Live runs: Result holds Name, TimeMS so far and the partial Output (tail) and Stderr
)

type Event struct {
	Kind        EventKind
	SuiteKey    string // CompileFinished: opaque identity for merging partial Test Runs
	TestCount   int    // before applying Only
	Cached      bool   // CompileFinished: binary reused
	Interpreted bool   // CompileFinished: nothing to compile
	Err         string // CompileFinished: compiler output when it failed
	Result      Result // TestFinished, Output
	Verdict     string // Done: overall (first failing verdict, else AC; CE if compilation failed)
}

// Run compiles then runs every test sequentially, streaming events. The channel is closed after Done.
func Run(ctx context.Context, spec Spec) <-chan Event {
	ch := make(chan Event, 8)
	go func() {
		defer close(ch)
		r := &run{spec: spec, ctx: ctx}
		if spec.Live {
			r.live = func(res Result) {
				select {
				case ch <- Event{Kind: Output, Result: res}:
				default: // a snapshot: the next one supersedes it, and the child must never wait on the UI
				}
			}
		}
		ch <- Event{Kind: CompileStarted}
		cached, err := r.compile()
		if err != nil {
			ch <- Event{Kind: CompileFinished, Err: err.Error()}
			ch <- Event{Kind: Done, Verdict: CE}
			return
		}
		ev := Event{Kind: CompileFinished, Cached: cached, Interpreted: len(spec.Lang.Compile) == 0, TestCount: len(spec.Tests)}
		if spec.Live { // only interactive runs reuse per-case verdicts
			ev.SuiteKey = r.suiteKey()
		}
		ch <- ev
		overall := AC
		for _, t := range spec.Tests {
			if ctx.Err() != nil {
				break
			}
			if len(spec.Only) > 0 && !slices.Contains(spec.Only, t.Name) {
				continue
			}
			res := r.sanitize(t, r.runTest(t))
			ch <- Event{Kind: TestFinished, Result: res}
			if overall == AC && res.Verdict != AC {
				overall = res.Verdict
			}
		}
		ch <- Event{Kind: Done, Verdict: overall}
	}()
	return ch
}

type run struct {
	spec Spec
	ctx  context.Context
	bin  string
	live func(Result) // nil unless Spec.Live

	dbg    *run // sanitizer build of the Solution, made on the first failure
	dbgBad bool // it cannot be made
}

func expand(argv []string, vars map[string]string) []string {
	out := make([]string, len(argv))
	for i, a := range argv {
		for k, v := range vars {
			a = strings.ReplaceAll(a, k, v)
		}
		out[i] = a
	}
	return out
}

func (r *run) vars() map[string]string {
	return map[string]string{"{src}": r.spec.Solution, "{bin}": r.bin, "{dir}": filepath.Dir(r.spec.Solution), "{include}": config.IncludeDir()}
}

// compile builds the Solution unless this workspace, toolchain, source and local headers match a cached build.
func (r *run) compile() (cached bool, err error) {
	if len(r.spec.Lang.Compile) == 0 {
		return true, nil // interpreted
	}
	base, err := r.buildKey()
	if err != nil {
		return false, err
	}
	dir := filepath.Dir(r.spec.Solution)
	track := trackHeaders(r.spec.Lang.Compile)
	depfile := base + ".d"
	final, reusable := base, true
	if track {
		final, reusable = headerKey(base, dir, depfile)
	}
	if reusable {
		if st, err := os.Stat(final); err == nil && st.Mode().IsRegular() {
			r.bin = final
			return true, nil
		}
	}
	if err := os.MkdirAll(r.spec.CacheDir, 0o755); err != nil {
		return false, err
	}
	// Isolate simultaneous builds (editor save + manual test, or two CLIs).
	work, err := os.MkdirTemp(r.spec.CacheDir, ".build-*")
	if err != nil {
		return false, err
	}
	defer os.RemoveAll(work)
	tmp := filepath.Join(work, "out")
	r.bin = tmp
	argv := expand(r.spec.Lang.Compile, r.vars())
	if track {
		argv = append(argv, "-MMD", "-MF", tmp+".d", "-MT", "verd")
	}
	cmd := exec.CommandContext(r.ctx, argv[0], argv[1:]...)
	cmd.Dir = filepath.Dir(r.spec.Solution)
	out, err := cmd.CombinedOutput()
	if err != nil {
		msg := strings.TrimSpace(string(out))
		if msg == "" {
			msg = err.Error()
		}
		return false, errors.New(msg)
	}
	if track {
		if key, ok := headerKey(base, dir, tmp+".d"); ok {
			final = key
			// Binary hits remain safe if the optional index cannot be saved.
			_ = os.Rename(tmp+".d", depfile)
		} else {
			// An unparseable depfile must not enable reuse of a stale binary.
			final = base + "-" + filepath.Base(work)
		}
	}
	if err := os.Rename(tmp, final); err != nil {
		return false, err
	}
	r.bin = final
	return false, nil
}

// capBuffer keeps at most max bytes and records overflow.
type capBuffer struct {
	mu       sync.Mutex
	buf      bytes.Buffer
	max      int
	overflow bool
	onFull   func()
}

func (c *capBuffer) Write(p []byte) (int, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if room := c.max - c.buf.Len(); len(p) > room {
		c.buf.Write(p[:max(room, 0)])
		if !c.overflow {
			c.overflow = true
			if c.onFull != nil {
				c.onFull()
			}
		}
	} else {
		c.buf.Write(p)
	}
	return len(p), nil // never error: the child must not die of EPIPE instead of being killed by us
}

// tail is a copy of the last n bytes written.
func (c *capBuffer) tail(n int) string {
	c.mu.Lock()
	defer c.mu.Unlock()
	b := c.buf.Bytes()
	return string(b[max(0, len(b)-n):])
}

func (r *run) runTest(t workspace.Test) Result {
	res := Result{Name: t.Name, LimitMB: r.spec.MemoryMB}
	want, err := os.ReadFile(t.Ans)
	if err != nil {
		return Result{Name: t.Name, Verdict: RE, Note: err.Error()}
	}
	res.Expected = string(want)
	in, err := os.Open(t.In)
	if err != nil {
		return Result{Name: t.Name, Verdict: RE, Note: err.Error()}
	}
	defer in.Close()
	res.Input = inputHead(in)

	argv := expand(r.spec.Lang.Run, r.vars())
	cmd := exec.Command(argv[0], argv[1:]...)
	cmd.Dir = filepath.Dir(r.spec.Solution)
	cmd.Stdin = in
	outCap := r.spec.OutputCap
	if outCap == 0 {
		outCap = defaultOutputCap
	}
	full := make(chan struct{})
	stdout := &capBuffer{max: outCap, onFull: func() { close(full) }}
	stderr := &capBuffer{max: stderrCap}
	cmd.Stdout, cmd.Stderr = stdout, stderr
	// LOCAL lets a Solution switch its debug output on (Python); the others make sanitizers print a stack on abort and UB
	cmd.Env = append(os.Environ(), "LOCAL=1", "ASAN_OPTIONS=handle_abort=1", "UBSAN_OPTIONS=print_stacktrace=1")
	prepare(cmd)

	mult := r.spec.Multiplier
	if mult == 0 {
		mult = 1
	}
	limit := time.Duration(float64(r.spec.TimeLimitMS)*mult) * time.Millisecond
	hard := max(2*limit, limit+time.Second)
	res.LimitMS = int(limit / time.Millisecond)

	start := time.Now()
	if err := cmd.Start(); err != nil {
		res.Verdict, res.Note = RE, err.Error()
		return res
	}
	probe := startMemProbe(cmd)
	done := make(chan struct{})
	defer close(done)
	go func() { // runaway printer: kill it rather than buffer forever
		select {
		case <-full:
			kill(cmd)
		case <-done:
		}
	}()
	if r.live != nil {
		defer r.startLive(t, start, stdout, stderr)()
	}
	killedByUs := false
	var mu sync.Mutex
	if r.spec.TimeLimitMS > 0 {
		timer := time.AfterFunc(hard, func() { mu.Lock(); killedByUs = true; mu.Unlock(); kill(cmd) })
		defer timer.Stop()
	}
	stopCtx := context.AfterFunc(r.ctx, func() { kill(cmd) })
	defer stopCtx()
	waitErr := cmd.Wait()
	elapsed := time.Since(start)

	res.TimeMS = int(elapsed / time.Millisecond)
	res.ExitCode = cmd.ProcessState.ExitCode()
	res.Signal = signalName(cmd.ProcessState)
	res.MemoryMB = probe.result(cmd.ProcessState)
	res.Output, res.Stderr = stdout.buf.String(), stderr.buf.String()
	mu.Lock()
	killed := killedByUs
	mu.Unlock()

	timedOut := killed || (r.spec.TimeLimitMS > 0 && elapsed > limit)
	r.judge(t, &res, timedOut, stdout.overflow, waitErr, outCap)
	if r.spec.OnFailure != nil && res.Verdict != AC && res.Verdict != Unk && r.ctx.Err() == nil {
		r.spec.OnFailure(res, io.NewSectionReader(in, 0, 1<<63-1))
		r.spec.OnFailure = nil
	}
	return res
}

// inputHead is the start of a test's input for the Result, cut at inputCap, and rewinds in. "" if empty.
func inputHead(in *os.File) string {
	head, _ := io.ReadAll(io.LimitReader(in, inputCap+1))
	if len(head) == 0 {
		return ""
	}
	s := string(head[:min(len(head), inputCap)])
	if len(head) > inputCap {
		s += "\n... (input truncated at 16 KiB)\n"
	}
	in.Seek(0, io.SeekStart)
	return s
}

// startLive emits Output snapshots every liveEvery. The returned func stops them and waits for the last one.
func (r *run) startLive(t workspace.Test, start time.Time, stdout, stderr *capBuffer) func() {
	stop, fin := make(chan struct{}), make(chan struct{})
	go func() {
		defer close(fin)
		tk := time.NewTicker(liveEvery)
		defer tk.Stop()
		for {
			select {
			case <-tk.C:
				r.live(Result{Name: t.Name, TimeMS: int(time.Since(start) / time.Millisecond), Output: stdout.tail(liveCap), Stderr: stderr.tail(liveCap)})
			case <-stop:
				return
			}
		}
	}()
	return func() { close(stop); <-fin } // no snapshot may outlive the test (the channel closes after Done)
}

// judge sets res.Verdict (and Note, Mismatch) for a finished run.
func (r *run) judge(t workspace.Test, res *Result, timedOut, overflow bool, waitErr error, outCap int) {
	switch {
	case timedOut:
		res.Verdict = TLE
	case overflow:
		res.Verdict, res.Note = RE, fmt.Sprintf("output limit exceeded (%d bytes)", outCap)
	case waitErr != nil:
		res.Verdict = RE
		if res.ExitCode == -1 && res.Signal == "" {
			res.Note = "killed by signal"
		}
	case r.spec.MemoryMB > 0 && res.MemoryMB > float64(r.spec.MemoryMB):
		res.Verdict = MLE
	default:
		r.judgeOutput(t, res)
	}
}

// judgeOutput compares a run that finished within its limits: the checker, the Comparison Mode, or no judgement.
func (r *run) judgeOutput(t workspace.Test, res *Result) {
	eps := r.spec.FloatEps
	if eps == 0 {
		eps = 1e-6
	}
	mode := r.spec.Mode
	if mode == "" {
		mode = Tokens
	}
	ok, mm := Compare(mode, res.Expected, res.Output, eps)
	switch {
	case len(r.spec.Checker) > 0:
		res.Verdict, res.Note = r.check(t, res.Output)
	case mode == None && res.Expected != "" && sameTokens(res.Expected, res.Output):
		res.Verdict = AC // One of several answers, and certainly a right one.
	case mode == None, strings.HasPrefix(t.Name, "custom-") && strings.TrimSpace(res.Expected) == "": // no answer yet: just show the output
		res.Verdict = Unk
	case ok:
		res.Verdict = AC
	default:
		res.Verdict, res.Mismatch, res.Text = WA, mm, textNumbers(r.spec.Solution, res.Input)
	}
}

func sameTokens(want, got string) bool {
	ok, _ := Compare(Tokens, want, got, 0)
	return ok
}

// check runs the custom checker on a finished test: checker <input> <output> <answer>, exit 0 = AC.
func (r *run) check(t workspace.Test, output string) (verdict, note string) {
	f, err := os.CreateTemp("", "verd-out-*")
	if err != nil {
		return RE, err.Error()
	}
	defer os.Remove(f.Name())
	f.WriteString(output)
	f.Close()
	argv := append(slices.Clone(r.spec.Checker), t.In, f.Name(), t.Ans)
	out, err := exec.CommandContext(r.ctx, argv[0], argv[1:]...).CombinedOutput()
	if err == nil {
		return AC, ""
	}
	msg := strings.TrimSpace(string(out))
	if msg == "" {
		msg = "checker rejected the output"
	}
	return WA, "checker: " + clipLine(msg)
}

func clipLine(s string) string {
	s, _, _ = strings.Cut(s, "\n")
	if r := []rune(s); len(r) > 200 {
		return string(r[:200]) + "..."
	}
	return s
}

// sanitizerMarks are what a sanitizer or libstdc++ debug-mode abort prints.
var sanitizerMarks = []string{"Sanitizer", "runtime error:", "Error: attempt to"}

// debugArgv uses the profile's complete diagnostic build command if set.
// Otherwise keep the automatic sanitizer build for recognized drivers.
func debugArgv(lang config.Lang) []string {
	compile := lang.Compile
	if len(compile) == 0 {
		return nil
	}
	if len(lang.DebugCompile) > 0 {
		return lang.DebugCompile
	}
	if !strings.Contains(filepath.Base(compile[0]), "g++") && !strings.Contains(filepath.Base(compile[0]), "gcc") {
		return nil
	}
	out := []string{compile[0], "-g", "-fsanitize=address,undefined", "-fno-sanitize-recover=undefined"}
	if strings.Contains(compile[0], "g++") {
		out = append(out, "-D_GLIBCXX_DEBUG")
	}
	for _, a := range compile[1:] {
		out = append(out, strings.Replace(a, "-O2", "-O1", 1))
	}
	return out
}

// sanitize reruns a failed (WA or RE) test on a sanitizer build. If that run reports a memory error
// or undefined behavior, its message replaces the test's stderr: it names the line a bare SIGSEGV or a
// silent wrong answer does not. The verdict is unchanged. Skipped when no such build is possible.
func (r *run) sanitize(t workspace.Test, res Result) Result {
	if res.Verdict != WA && res.Verdict != RE || r.ctx.Err() != nil {
		return res
	}
	if r.dbg == nil {
		spec := r.spec
		spec.OnFailure = nil
		spec.Lang.Compile = debugArgv(r.spec.Lang)
		r.dbg = &run{spec: spec, ctx: r.ctx}
		if spec.Lang.Compile == nil {
			r.dbgBad = true
		} else if _, err := r.dbg.compile(); err != nil {
			r.dbgBad = true // missing libasan etc: carry on without
		}
	}
	if r.dbgBad {
		return res
	}
	d := r.dbg.runTest(t)
	if len(r.spec.Lang.DebugCompile) > 0 {
		// Other toolchains can report useful diagnostics without GCC markers.
		// Keep the original failure, but avoid repeating identical stderr.
		if d.Stderr != "" && d.Stderr != res.Stderr {
			if res.Stderr != "" && !strings.HasSuffix(res.Stderr, "\n") {
				res.Stderr += "\n"
			}
			res.Stderr += "[verd: debug rerun]\n" + d.Stderr
		}
		return res
	}
	for _, m := range sanitizerMarks {
		if strings.Contains(d.Stderr, m) {
			res.Stderr = "[verd: rerun with sanitizers]\n" + d.Stderr
			break
		}
	}
	return res
}

// Build compiles src (cached like a Test Run) and returns the argv that runs it.
func Build(ctx context.Context, l config.Lang, src, cacheDir string) (argv []string, cached bool, err error) {
	r := &run{spec: Spec{Solution: src, Lang: l, CacheDir: cacheDir}, ctx: ctx}
	if cached, err = r.compile(); err != nil {
		return nil, false, err
	}
	return expand(l.Run, r.vars()), cached, nil
}
