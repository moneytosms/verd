# Verd Desktop

A Wails v2 window on the same Verd workspace as the terminal and Neovim. It does not install another judge or need a local HTTP daemon for the UI. The front end is embedded, with no Node build step. Browser pairing is optional.

## Download

Unsigned v1.0.0 preview: [macOS (Apple silicon)](https://github.com/moneytosms/verd/releases/download/v1.0.0/verd-desktop-preview_1.0.0_darwin_arm64.tar.gz) · [Linux (x64)](https://github.com/moneytosms/verd/releases/download/v1.0.0/verd-desktop-preview_1.0.0_linux_amd64.tar.gz) · [SHA-256 checksums](https://github.com/moneytosms/verd/releases/download/v1.0.0/checksums.txt).

Extract the archive and keep the bundle together. Open `Verd.app` on macOS or run `./verd-linux/verd-desktop` on Linux with GTK 3 and WebKitGTK 4.1. The bundle includes its own matching CLI. [Start with the offline lesson](#your-first-solve) or build from source below if your platform blocks unsigned apps.

## Build on your own machine

Use the Go toolchain in [go.mod](../go.mod) on the target OS and architecture, with cgo enabled for the desktop host. The desktop module pins Wails separately from the terminal. Neither the Wails CLI nor a global installation of Verd is required.

- **macOS**: install Xcode Command Line Tools (`xcode-select --install`). WebKit is provided by macOS.
- **Ubuntu 24.04 / Debian 13**: `sudo apt install build-essential pkg-config libgtk-3-dev libwebkit2gtk-4.1-dev xdg-utils`.
- **Arch Linux**: `sudo pacman -S --needed base-devel pkgconf gtk3 webkit2gtk-4.1 xdg-utils`.

From the repository root:

```sh
./desktop/build.sh
# Linux
./dist/verd-linux/verd-desktop
# macOS
open dist/Verd.app
```

Keep the whole Linux directory or macOS bundle together. Both contain `verd`, `verd-desktop` and a separate `verd-judge` helper. Desktop checks the CLI checksum at startup and the judge checksum before launching it. This detects a mismatched pair, not a malicious replacement of both binaries. Rebuild both after changing either module. These are local, unsigned development builds, not a notarized or store release. On Linux the target system must have GTK 3, WebKitGTK 4.1 and a graphical session. Install the compiler or interpreter for the languages you plan to run. If Finder's PATH misses a tool, start `./dist/Verd.app/Contents/MacOS/verd-desktop` from your configured terminal and check **Help**.

## Your first solve

Choose **Settings → Take the tour** any time. The arrow keys, Back, Next and Skip move through the actual controls without changing your workspace or preferences.

1. Choose **Help**, check your tools and confirm the workspace. The folder picker edits the same `workspace` option as `verd config set workspace`. Use an absolute, private folder that you trust. Changing it does not move files. Restart an existing terminal session to pick up the new setting.
2. Try the offline lesson using Python 3, C or C++. Select **Start solving** to open the built-in editor. Your code saves as you type. Run the local tests. Desktop refuses a stale save if the file changed in another editor. To use your OS handler instead, choose **Settings → Editor → Open solutions in → Your default app**, or copy the path to Neovim. The starter intentionally fails two examples. Rerun after correcting it. Local test verdicts are not online submissions.
3. Refresh the archive explicitly for online problems. Normal list and filter requests read the local catalog. Paste an official problem URL into search and press Enter to retain a contest or Gym route. Site permissions and network availability still apply.

### Reading a problem

The full statement, editor split and narrow reader use the same structured
view. Emphasis, scripts, lists, code and tables stay intact. Supported
inline and display TeX is typeset offline with [KaTeX](https://katex.org/)
and native MathML. Unrecognized formulas keep their source. Select a
statement link to copy its address without navigating the app.

Click a diagram to fit it to the window, see actual pixels, or zoom to 2×.
Press Esc to return. Desktop loads visible public judge diagrams without
login cookies, not arbitrary external URLs. Only bounded raster images are
decoded and re-encoded as PNG. External hosts, SVGs, oversized diagrams
and unrecognized image routes may require the original problem page.
A failed load can be retried. An older snapshot without structured content
falls back to the plain statement.

### Working in the editor

The problem list folds away when the built-in editor opens. Choose Problems, Saved or Recent on the rail, or click the problem ID in the toolbar, to browse over your code. Esc returns to it.

- **F4** toggles the statement beside your solution. Below 1,000 px it opens a reader over the editor; press Esc to return to your cursor.
- **F6** focuses the code. Run tests with **Ctrl/Cmd + Enter**.
- Your code saves shortly after you stop typing. Turn off **Save while you type** to save by hand with **Ctrl/Cmd + S**. A file changed by another program is never overwritten silently.
- The sliders button beside the file name holds the **editor options**: code size, indent, theme, Vim keys, line wrapping, relative line numbers and bracket closing. **Ctrl/Cmd + =**, **−** and **0** change the code size.
- **Ctrl/Cmd + F** finds, with match case, whole word and regular expressions. **Ctrl + H** (**⌘⌥F** on a Mac) adds replace.
- With Vim keys on, the status line shows the mode. `:w` saves, `:q` returns to the problem list (`:wq`, `:x` and `ZZ` save first), `:run` runs your tests and `:submit` opens the submit steps. Click the mode to turn Vim off. Mappings in vimrc form (`inoremap jk <Esc>`) go in **Settings**, under Vim keys.
- Drag a divider or focus it and use arrows, Home or End. Enter collapses that pane. Sizes are remembered.

New files start with a few lines until you add a Codeforces handle, then with verd's full contest template. Choose one for good under **Settings → New files start with**. A template of your own is always used.

### Tests

When your samples pass, verd also times your code on a made-up input as large as
the problem allows, if it can work out the format. It checks the time, not the
answer.

**Stress test** finds an input that breaks your code. It opens two more files
beside your solution: `brute`, a slow answer you are sure of, and `gen`, which
prints one random input. verd compares the two answers on small random inputs
for up to 20 seconds, and **Save as a test** keeps the input it finds.

When a sample packs many cases into one input, verd highlights the case that failed and **Make case N its own test** copies it into a new test. `Alt`+`1` to `9` shows a test, `Ctrl/Cmd`+`Shift`+`Enter` opens the submit steps.

Each test is a tab. After a wrong answer, the first differing value is marked in the expected output and in yours. Compile errors appear under the line they are about. **Add a test** keeps your own input and expected output beside the samples, and the CLI and terminal run it too. If you edit the code after a run, the old verdict is dimmed.

### Finding problems

**Ctrl/Cmd + K** searches problems and commands from any screen. The whole local archive is held in memory, so results appear as you type. Search understands `dp 1200-1500 unsolved`, `easy graphs`, small typos, IDs and pasted links. **Difficulty** and **Topic** narrow the list from two menus above it. Easy means rated up to 1200, medium 1300 to 1700 and hard 1800 and up. Home suggests problems near your rating or in topics you rarely solve, and shows what is due for review.

### Against the clock

**Timed practice** on Home picks a problem you have not solved, at the
difficulty and topic you choose, and starts a 15, 30, 45 or 60 minute limit.
Click the clock while coding to pause it or set a limit on any problem.
Choose three or five problems for a round: one clock for all of them, the
problems as A, B, C beside it, and ICPC penalties. **Progress** lists how each
one went. These results stay on this computer.

### Hints

**Hints** under a problem's name opens one nudge at a time: what the input
limits allow, then its topics, then, if you ask, what the authors wrote. Their
text is downloaded from Codeforces and opens step by step, the answer last.
Many older contests have no text that can be split this way, and CSES has none.

### Themes

Choose **Theme** on the rail. Moving through the list previews each theme on the whole window; Enter keeps it and Esc goes back. There are eleven dark and four light themes, including Tokyo Night, Dracula, Catppuccin, Gruvbox, Nord, One Dark and Solarized. The default follows your system. Settings also has text size, statement font and a high-contrast mode. For source rebuilds of the editor, see [the editor guide](editor/README.md).

The app reads Verd's usual XDG config and data directories. It never executes a solution from a browser click. Only run code you trust: the CLI's local compiler, toolchain and programs run with your permissions, not in an isolation sandbox. The host rejects arbitrary commands and file actions outside the active workspace. Run cancellation asks the CLI to stop child processes and bounds the wait. The JSON response limit is 8 MiB.

## One configuration directory

Desktop, TUI and CLI use the same `$XDG_CONFIG_HOME/verd/` directory, defaulting to `~/.config/verd/` on both Linux and macOS. If you override XDG paths in a shell, make sure a GUI launch inherits the same environment. Otherwise launch the desktop executable from that shell.

- `config.toml` is the existing shared configuration. Workspace, language profiles and the browser port belong here.
- `desktop.json` holds only desktop appearance, splitter positions, statement visibility, editor mode, optional code intelligence, spoiler visibility, Vim navigation and mappings, and reduced-motion settings. Desktop saves this file atomically with mode `0600`. The first launch after upgrading imports known fields from the legacy WebView `verd.prefs` key when no native preferences file exists. A damaged or unsafe file is not overwritten: inspect it and check its permissions before restarting.
- Saved and recently viewed problems are WebView history, not configuration. Source code, credentials and pairing keys are never stored in `desktop.json`. Code intelligence starts off and requires explicit opt-in, even after migration.

## Review before submitting

For a real online problem, review your saved solution first. The compact judge window uses an isolated WebKit process without the desktop bridge. It opens only supported official judge routes. Temporary sessions are the default. Enable remembered sign-in only on a private computer if supported. Closing Verd closes this helper. This window does not use your regular browser's session. See [sign-in, privacy and fallback](judge/README.md).

If sign-in or navigation is blocked, choose the system browser explicitly. The compact window never falls back, hands over credentials or submits by itself. Check the contest, problem, language and code on the judge before clicking Submit yourself. The offline lesson has no submission page.

### Auto submit

With **Press Submit for me** on (Help, **Connect the browser extension**) and **Auto-submit** on in the extension, **Submit** opens your regular browser, which fills in the page and presses Submit. Desktop shows the Codeforces verdict if your handle is set. This is the shared `submit_mode = "auto"` setting, so it applies in the terminal too. [How it works](../docs/submit.md#auto-submit)

## Progress without an account

**Progress** counts every problem whose tests you pass on this computer, with the topics covered and what to try next. These are your own test results, not judge verdicts. Add a Codeforces handle for rating, history and weakest topics.

## Export a local stats card

Open **Progress** on the rail and choose the export options. The page uses local history. Choose PNG, SVG or PDF and a palette. Profile and sample problem links are opt-in. The native save dialog supplies the destination. Choose a **new** filename with the selected extension; existing files are not overwritten. Nothing is uploaded.

## Solve from a browser

See [the companion](../extension/README.md). In Desktop's **Help** panel enable integration, then explicitly generate a key. If previously disabled this saves `extension_port = 27184` in the shared config. Enter the **base port** (normally 27184) and **desktop key** in the extension. Desktop binds loopback on the adjacent port (27185 normally, 65534 for base 65535). Its key is independent of the terminal's. Generating a new key revokes the old pairing. Keep keys private.

A signed open request queues one preview for a running desktop, not a test, editor launch or submission. Your saved solution leaves Desktop only after you choose Submit with auto submit on. Close dialogs to view the incoming problem. If the listener is busy or unavailable, use the normal URL flow instead. Set `extension_port` to 0 in Verd's config and restart both clients to disable the listeners. No listener starts for an unconfigured installation.

## Verify and profile

Run the native package check without a display. It verifies the CLI and judge helper hashes, checks the helper without opening a page, and runs a real list request, not rendering, input latency or user interaction.

```sh
bin="$PWD/dist/verd-linux" # macOS: bin="$PWD/dist/Verd.app/Contents/MacOS"
"$bin/verd-desktop" --check
cd desktop
export VERD_TEST_CLI="$bin/verd"
go vet ./...
go test -race ./...
go test -run '^$' -bench . -benchmem -count 5
```

The real CLI test uses a temporary workspace and Python 3, exercises the offline lesson from wrong answer to accepted, and never touches your solution folder. Without `VERD_TEST_CLI` the integration test and CLI transport benchmark skip. The list benchmark uses a warm **empty** local database and includes launching a fresh CLI per operation. The handoff benchmark is entirely in-process. Neither number is a frame-time measurement.

On Linux, with Xvfb, xauth and dbus-run-session installed, run `./desktop/webview-smoke.sh` from the repository root after building. This uses a disposable copy with an appended probe, the real Wails runtime and the normal content security policy. It clicks the lesson button and asserts three cases and a MathML fraction render before preparing a temporary solution. It does not alter the distributed package.

For local development only, a host built directly with `go build -tags desktop,production,webkit2_41` (omit `webkit2_41` on macOS) uses an absolute `VERD_CLI` override or `verd` on PATH instead of a pinned sibling. Use a CLI from the same checkout.

### Reference measurements

Development Linux amd64 build, Go 1.27.3, shared AMD EPYC 9V74 runner. Three one-second benchmark samples gave these medians:

| Measurement | Median | Range |
| --- | ---: | ---: |
| Check for a waiting browser preview, inside Go | 1.16 µs | 0.92–1.74 µs |
| Desktop request through a new CLI process, empty archive, limit 50 | 26.92 ms | 24.54–28.11 ms |

A separate process timing of the native `--check` command, including library loading, executable verification, offline judge check and CLI query, took 188 ms with a fresh temporary profile and a median 180 ms on the next 15 invocations. These are not GUI startup times or predictions for full archives. The runner was shared; measure on your machine before comparing builds.
