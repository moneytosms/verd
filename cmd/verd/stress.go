package main

import (
	"context"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/moneytosms/verd/internal/big"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/practice"
	"github.com/moneytosms/verd/internal/runner"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/stress"
	"github.com/moneytosms/verd/internal/workspace"
)

// prepareStress resolves path to a Problem and builds its stress spec. Errors are *exitError code 2.
func prepareStress(ctx context.Context, cfg config.Config, cacheDir string, detail detailFunc, savedMode modeFunc, path string, iter int, limit time.Duration, jobs, batch, multi int) (workspace.Ref, stress.Spec, error) {
	ref, err := workspace.New(cfg.Workspace).Resolve(path, cfg.Lang)
	if err != nil {
		return ref, stress.Spec{}, &exitError{2, err.Error()}
	}
	var d *scrape.Detail
	if practice.IsLesson(ref.Contest, ref.Index) {
		d = practice.LessonDetail()
	} else {
		d, err = detail(ctx, ref.Contest, ref.Index)
	}
	if err != nil {
		return ref, stress.Spec{}, &exitError{2, err.Error()}
	}
	if d.Interactive {
		return ref, stress.Spec{}, &exitError{2, "interactive Problem: stress unsupported"}
	}
	mode := ""
	if savedMode != nil {
		mode = savedMode(ref.Contest, ref.Index)
	}
	spec, err := buildStress(cfg, cacheDir, ref, d, runner.Mode(mode), iter, limit, jobs, batch, multi)
	if err != nil {
		return ref, spec, &exitError{2, err.Error()}
	}
	return ref, spec, nil
}

// stressCmd runs `verd stress <file>`: gen + brute helpers are created from Templates if missing.
// Exit 0 only if no counterexample was found within the limits.
func stressCmd(ctx context.Context, out io.Writer, cfg config.Config, cacheDir string, detail detailFunc, savedMode modeFunc, path string, iter int, limit time.Duration, jobs, batch, multi int) error {
	_, spec, err := prepareStress(ctx, cfg, cacheDir, detail, savedMode, path, iter, limit, jobs, batch, multi)
	if err != nil {
		return err
	}
	var r stress.Result
	start := time.Now()
	for e := range recordedStress(ctx, cfg, spec) {
		if e.Done {
			r = e.Result
		}
	}
	err = printStress(out, r)
	if r.Kind == stress.Limit {
		fmt.Fprintf(out, "%.0f iterations/s\n", float64(r.Iterations)/time.Since(start).Seconds())
	}
	return err
}

var (
	tagRE   = regexp.MustCompile(`<[^>]*>`)
	largeRE = regexp.MustCompile(`[a-zA-Z]_\{?[ij]\}?[^.]{0,24}(?:≤|\\leq?)\s*(?:\d·)?10\^\{?(?:9|1\d)\b`)
	supRE   = regexp.MustCompile(`<sup[^>]*>`)
	subRE   = regexp.MustCompile(`<sub[^>]*>`)
	belowRE = regexp.MustCompile(`[^\w\s}]\s*[-\x{2212}]\s*\d[\d\s^{}·,]{0,16}(?:≤|\\le)`)
)

// negativeLimit reports whether the statement lets a value go below zero ("-10^9 ≤ a").
func negativeLimit(statement string) bool {
	return belowRE.MatchString(strings.ReplaceAll(tagRE.ReplaceAllString(statement, ""), `\cdot`, "·"))
}

// withNegatives makes the starter generator print both signs; a bug such as "best = 0" hides otherwise.
func withNegatives(tmpl string) string {
	return strings.NewReplacer("cout << rnd(1, size)", "cout << rnd(-size, size)", `"%d%c", rand() % size + 1`, `"%d%c", rand() % (2 * size + 1) - size`,
		"print(*[rng.randint(1, size)", "print(*[rng.randint(-size, size)").Replace(tmpl)
}

// largeLimit reports whether the values in a list may be about as large as an int holds.
func largeLimit(statement string) bool {
	s := subRE.ReplaceAllString(supRE.ReplaceAllString(statement, "^"), "_")
	return largeRE.MatchString(strings.ReplaceAll(tagRE.ReplaceAllString(s, ""), `\cdot`, "·"))
}

// withLarge makes one input in five use values up to the limit; an int that overflows hides otherwise.
func withLarge(tmpl string) string {
	const why = "now and then huge values, to catch overflow"
	return strings.NewReplacer(
		"    int n = rnd(1, size);\n", "    int n = rnd(1, size);\n    int most = rnd(1, 5) == 1 ? 1000000000 : size; // "+why+"\n",
		"cout << rnd(1, size)", "cout << rnd(1, most)", "cout << rnd(-size, size)", "cout << rnd(-most, most)",
		"    int n = rand() % size + 1;\n", "    int n = rand() % size + 1;\n    int most = rand() % 5 == 0 ? 1000000000 : size; // "+why+"\n",
		`"%d%c", rand() % size + 1`, `"%d%c", rand() % most + 1`,
		`"%d%c", rand() % (2 * size + 1) - size`, `"%d%c", (int)(rand() % (2LL * most + 1) - most)`,
		"n = rng.randint(1, size)\n", "n = rng.randint(1, size)\nmost = 10**9 if rng.randint(1, 5) == 1 else size  # "+why+"\n",
		"print(*[rng.randint(1, size)", "print(*[rng.randint(1, most)", "print(*[rng.randint(-size, size)", "print(*[rng.randint(-most, most)").Replace(tmpl)
}

// shaped fits the starter generator to the input the samples show: a number of tests first, and
// a few numbers on one line where there is no list.
func shaped(tmpl string, d *scrape.Detail) string {
	many := severalTests(d.Statement)
	if len(d.Samples) == 0 {
		return tmpl
	}
	lines := strings.Split(strings.TrimSpace(d.Samples[0].Input), "\n")
	if many {
		if n, err := strconv.Atoi(strings.TrimSpace(lines[0])); err != nil || n < 1 {
			return tmpl
		} else if lines = lines[1:]; len(lines) != n {
			lines = nil
		}
	} else if len(lines) != 1 {
		lines = nil
	}
	few := 0
	for i, line := range lines {
		words := strings.Fields(line)
		for _, w := range words {
			if _, err := strconv.ParseInt(w, 10, 64); err != nil {
				words = nil
				break
			}
		}
		if len(words) == 0 || len(words) > 6 || i > 0 && len(words) != few {
			few = 0
			break
		}
		few = len(words)
	}
	const first = "one test"
	if few > 0 {
		n := strconv.Itoa(few)
		tmpl = strings.NewReplacer("    int n = rnd(1, size);\n", "    int n = "+n+"; // numbers on the line\n", "    cout << n << \"\\n\";\n", "",
			"    int n = rand() % size + 1;\n", "    int n = "+n+"; // numbers on the line\n", "    printf(\"%d\\n\", n);\n", "",
			"n = rng.randint(1, size)\n", "n = "+n+"  # numbers on the line\n", "print(n)\n", "").Replace(tmpl)
		tmpl = strings.NewReplacer("    int n = ", "    // size *= 100; // larger numbers, for bugs that small ones hide\n    int n = ",
			"\nn = ", "\n# size *= 100  # larger numbers, for bugs that small ones hide\nn = ").Replace(tmpl)
		if lows, ok := big.Lows(d.Statement, few, many); ok && slices.Max(lows) > 1 && slices.Min(lows) >= 0 {
			tmpl = withLows(tmpl, lows)
		}
	}
	if many {
		tmpl = strings.NewReplacer("    int n = ", "    cout << 1 << \"\\n\"; // "+first+"\n    int n = ", "\nn = ", "\nprint(1)  # "+first+"\nn = ").Replace(tmpl)
		if strings.Contains(tmpl, "<stdio.h>") {
			tmpl = strings.Replace(tmpl, "cout << 1 << \"\\n\";", "printf(\"1\\n\");", 1)
		}
	}
	return tmpl
}

// withLows starts each number on the line at the smallest value the statement allows.
func withLows(tmpl string, lows []int) string {
	list := strings.Trim(strings.Join(strings.Fields(fmt.Sprint(lows)), ", "), "[]")
	const why = "smallest value of each"
	mark := "// numbers on the line\n"
	tmpl = strings.Replace(tmpl, mark, mark+"    int low[] = {"+list+"}; // "+why+"\n", 1)
	mark = "# numbers on the line\n"
	tmpl = strings.Replace(tmpl, mark, mark+"low = ["+list+"]  # "+why+"\n", 1)
	for _, top := range []string{"size", "most"} {
		tmpl = strings.NewReplacer("cout << rnd(1, "+top+")", "cout << rnd(low[i], low[i] + "+top+" - 1)",
			`"%d%c", rand() % `+top+" + 1", `"%d%c", rand() % `+top+" + low[i]",
			"cout << rnd(-"+top+", "+top+")", "cout << rnd(low[i], low[i] + "+top+" - 1)",
			`"%d%c", rand() % (2 * size + 1) - size`, `"%d%c", rand() % size + low[i]`, `"%d%c", (int)(rand() % (2LL * most + 1) - most)`, `"%d%c", rand() % most + low[i]`,
			"print(*[rng.randint(1, "+top+") for _ in range(n)])", "print(*[rng.randint(x, x + "+top+" - 1) for x in low])",
			"print(*[rng.randint(-"+top+", "+top+") for _ in range(n)])", "print(*[rng.randint(x, x + "+top+" - 1) for x in low])").Replace(tmpl)
	}
	return tmpl
}

// eachTest gives the starter brute the loop over the tests, which the statement says are there.
func eachTest(tmpl string) string {
	return strings.NewReplacer("int main() {\n}", "int main() {\n    int t;\n    cin >> t;\n    while (t--) {\n    }\n}",
		"int main(void) {\n    return 0;", "int main(void) {\n    int t;\n    scanf(\"%d\", &t);\n    while (t--) {\n    }\n    return 0;",
		"def main():\n    pass\n", "def main():\n    for _ in range(int(input())):\n        pass\n").Replace(tmpl)
}

// buildStress creates the gen and brute helpers from Templates if missing and assembles the spec.
// mode "" means the Problem's default Comparison Mode.
func buildStress(cfg config.Config, cacheDir string, ref workspace.Ref, d *scrape.Detail, mode runner.Mode, iter int, limit time.Duration, jobs, batch, multi int) (stress.Spec, error) {
	ws := workspace.New(cfg.Workspace)
	l := cfg.Lang[ref.Lang]
	tdir := cfg.TemplatesPath()
	var progs [2]stress.Program
	for i, kind := range []string{"gen.", "brute."} {
		tmpl, _ := workspace.LoadKindTemplate(tdir, kind, ref.Lang, l)
		if kind == "gen." && negativeLimit(d.Statement) {
			tmpl = withNegatives(tmpl)
		}
		if kind == "gen." && largeLimit(d.Statement) {
			tmpl = withLarge(tmpl)
		}
		if kind == "gen." && multi <= 1 {
			tmpl = shaped(tmpl, d)
		}
		if kind == "brute." && severalTests(d.Statement) {
			tmpl = eachTest(tmpl)
		}
		p, err := ws.EnsureKind(ref.Contest, ref.Index, kind, l, tmpl)
		if err != nil {
			return stress.Spec{}, err
		}
		progs[i] = stress.Program{Path: p, Lang: l}
	}
	if mode == "" {
		mode = runner.Mode(d.DefaultMode())
	}
	var validator stress.Program
	if v := filepath.Join(ws.Dir(ref.Contest, ref.Index), "validator."+l.Ext); fileExists(v) {
		validator = stress.Program{Path: v, Lang: l}
	}
	return stress.Spec{Validator: validator, Gen: progs[0], Solution: stress.Program{Path: ref.Path, Lang: l}, Brute: progs[1],
		CacheDir: filepath.Join(cacheDir, "build"), Mode: mode, FloatEps: cfg.FloatEps,
		TimeLimitMS: int(float64(d.TimeLimitMS) * cfg.TimeMultiplier), MaxIter: iter, Timeout: limit, Jobs: jobs, Batch: batch, Multi: multi}, nil
}

// printStress reports a finished stress run. Only "no counterexample" returns nil.
func printStress(out io.Writer, r stress.Result) error {
	switch r.Kind {
	case stress.Limit:
		fmt.Fprintf(out, "no counterexample in %d iterations\n", r.Iterations)
		return nil
	case stress.Cancelled:
		return &exitError{1, "cancelled"}
	case stress.Error:
		return &exitError{2, r.Err}
	case stress.Mismatch:
		fmt.Fprintf(out, "MISMATCH at %s (iteration %d)\ninput:\n%s\nbrute:\n%s\nsolution:\n%s", r.SeedLabel(), r.Iterations, r.Input, r.Want, r.Got)
	default:
		fmt.Fprintf(out, "%s at %s (iteration %d)\ninput:\n%s%s\n", r.Kind, r.SeedLabel(), r.Iterations, r.Input, r.Err)
	}
	return &exitError{1, ""}
}

// stressHelpers are where a Solution's gen and brute live and whether either is still missing.
func stressHelpers(cfg config.Config, ref workspace.Ref) (gen, brute string, missing bool) {
	l := cfg.Lang[ref.Lang]
	dir := workspace.New(cfg.Workspace).Dir(ref.Contest, ref.Index)
	gen, brute = filepath.Join(dir, "gen."+l.Ext), filepath.Join(dir, "brute."+l.Ext)
	for _, p := range []string{gen, brute} {
		if _, err := os.Stat(p); err != nil {
			missing = true
		}
	}
	return
}
