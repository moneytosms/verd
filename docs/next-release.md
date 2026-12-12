# Verd 1.0

The [installer](../README.md#install) installs the CLI and terminal UI. Desktop, the browser companion and the Neovim plugin are separate. Use matching versions if you combine them. [Desktop shortcuts and first solve](./guide/desktop.md)

## Pick a starting point

### New to competitive programming

Start with the offline lesson. No judge account, network sync or editor
plugin is needed. Install Python 3 or use a C or C++ compiler.

- **Desktop:** follow the [macOS or Linux build steps](../desktop/README.md#build-on-your-own-machine).
  Run `./desktop/build.sh` from the repository root after installing the native
  dependencies. Launch `open dist/Verd.app` on macOS or
  `./dist/verd-linux/verd-desktop` on Linux. Keep the bundle intact: each
  Wails window uses the matching CLI packaged beside it. In **Setup**, check
  your tools and workspace. Start the offline lesson, prepare a solution,
  save your changes in **Solution** and run the samples.
- **Terminal:** [build the CLI](#terminal-or-editor) and run
  `verd learn --lang python`. Copy the test command it prints.

**1 of 3 passing is intentional.** Look at the sample with seven people and
three seats per table. Change the calculation so nobody is left standing,
save, then run all three again. [Practice guide](./practice.md)

### Starting from a problem in the browser

Load `extension/` unpacked in Chrome's developer mode, or temporarily load
`extension/manifest.json` from Firefox's `about:debugging`. Reload existing
problem tabs. [Installation and pairing](../extension/README.md)

- **Just reading?** Enable **Focus** for Codeforces. No Verd process or key
  is needed. Press Esc outside text fields to restore the page.
- **Already in Neovim?** Choose **Neovim · copy :VerdOpen**, enable **Show Solve
  in Verd** and paste the copied command into Neovim. This does not control
  your editor remotely.
- **Using Desktop or the terminal UI?** Pair each running client separately
  and enable **Show Solve in Verd**. In Desktop use **Setup**; in the TUI
  search Settings for **Pair browser** after enabling the listener.
  Enter the same base port for both, but use each client's own key.

**Auto** uses the last successful destination when both paired clients
respond, initially Desktop. Pin a client if you never want to switch.
A click sends a problem reference, not your browser session. It does not
launch a closed app, run a solution or submit. For a live contest use the
original contest URL. The extension cannot give Verd access to a restricted
statement.

### Terminal or editor

Install the CLI, or build from source as follows. From the repository root, use the Go version in [go.mod](../go.mod).
Keep this build on the current shell's PATH without replacing your installed CLI:

```sh
go build -o ./dist/bin/verd ./cmd/verd
export PATH="$PWD/dist/bin:$PATH"
verd init       # first setup only
verd doctor
verd            # open the terminal UI
```

Use **Ctrl+K** for actions and **?** for the current shortcuts.
For stock Neovim or LazyVim, point the [plugin](./neovim.md#optional-verdnvim-plugin)
at this local checkout. Start Neovim from the same shell or set its `bin`
to the absolute path of the matching CLI. Try `:checkhealth verd`,
`:VerdLearn python`, then `:VerdTest` on the saved file.

## Take the tour

- **Desktop:** select **Take a tour** on the start screen, or **Settings >
  Start tour** later. The highlight follows the actual controls.
- **TUI:** choose **Settings > Restart tour**, or press **Ctrl+K**, search for
  **Restart tour** and press Enter. Use the arrow keys or click **Back** and
  **Next**. Esc skips the rest. The tour previews tabs without changing your
  filters, launching an editor or testing code. It stays out of contest sessions.

## Keep one workspace

The TUI, desktop and editor use the same configured solution folder, language
templates and local judge. Changing the workspace does not move files.
Restart running clients after a change. Skip `verd --here` unless you want
to work in a different folder. Only test code and checkers you trust: they
run with your local permissions.

- **Review later:** `verd redo add FILE "Check the boundary case"` adds a
  reminder. `verd redo later FILE` postpones it. `verd redo done FILE` clears
  the reminder without marking the problem solved.
- **Reproduce a failure:** `verd replay show FILE` inspects the stored case.
  `verd replay run FILE` tests today's code against that case. Run
  `verd test FILE` for the full suite. The [practice export](./practice.md#data-and-export)
  contains private notes, paths and test data. Keep it off public profiles.
- **Desktop shortcuts:** **Ctrl/Cmd+K** opens commands. In **Settings**,
  adjust text size, density, surface and motion. Turn on **Vim navigation**
  for **j/k**, **gg/G** and **Ctrl+D/U** in the list and reader, and Vim
  bindings in the built-in editor. Use the Neovim plugin for your own config.
- **Code intelligence:** in Desktop Settings, turn on **On demand** or
  **Automatic**. Choose a system or custom server, or explicitly install the
  pinned Python server. clangd covers C/C++; Pyright covers Python. Editing and
  local tests work without either.
- **Vim keys in the TUI:** `verd keys preset vim` replaces custom bindings.
  Back them up first with `verd keys export > my-keys.toml` and restore with
  `verd keys import my-keys.toml`.

## Review a solution before submitting

For online problems in Desktop, open **Solution > Review submission**.
Check the saved code, copy it and choose the judge window or your browser.
On the official form, verify the account, problem and language before you
paste and submit. Closing the window does not confirm a submission.

For the same compact window from the TUI, run the CLI bundled with Desktop
and choose **Settings > Judge window > compact**. The standalone CLI falls
back to the regular browser. These shared settings also work from a terminal:

```sh
verd config set submit_window compact
verd config set remember_submit_login true  # optional, on a private computer only
```

The remembered WebKit profile is separate from your browser and shared by the
bundled clients for each judge. Private mode is the default. On macOS, remembering
requires macOS 14 or later. Live sign-in has not been verified.
[Sign-in and fallback](./submit.md#compact-window-in-the-cli-and-tui)

## Share a stats card

See solved counts for Codeforces and CSES, plus a Codeforces rating
breakdown. These are **local snapshots**, not live or verified profiles.
They count distinct cached Codeforces accepts and CSES solved marks,
not local sample passes. Refresh your history before sharing. If you use
multiple handles, keep separate Verd data directories: switching handles
alone does not separate cached results.

- **Desktop:** open **Stats** and, once there are solves, expand **Export
  progress**. Choose a format and palette, then **Save as…**.
- **TUI:** press **3** for Stats, then **e**. Use **f** for format, **t**
  for theme, **p** for profile and **l** for problem links. Press Enter to
  write the displayed filename in the current directory, or Esc to cancel.
- **CLI:** inspect the local totals with `verd api stats`. That JSON can
  include your handle and problem list. For a public card, use a new filename:

```sh
verd stats export --format svg --theme current --output verd.svg
verd stats export --format png --theme dark --output verd.png
verd stats export --format pdf --theme light --output verd.pdf
```

Profile and problem details are off by default. Add `--include-profile` or
`--include-problems` for your Codeforces handle or up to six example problems.
SVG and PDF can carry clickable links; PNG prints the addresses. Nothing is
uploaded or overwritten. For a GitHub profile, put the SVG next to your README and add
`![My Verd progress](./verd.svg)`. Regenerate the file to update the counts.

## Verification and limits

Codeforces is the default. [CSES](./sources.md) is optional. Local sample
results are not online verdicts. The desktop and extension packages are
unsigned previews, not store releases.

- [Desktop checks](../desktop/README.md#verify-and-profile) distinguish the
  bundled CLI check from the Linux WebKit window test. A successful build
  does not verify interactive use on macOS.
- [Companion checks](../extension/README.md#verify-before-publishing) cover
  routing and offline fixtures. Firefox 134 and 142 were exercised with
  local fixtures and preconfigured keys. This does not prove interactive
  pairing, real contest access or Chrome compatibility. Test both browsers
  on live pages before distribution.
- [CLI measurements](./cli-api.md#reproducing-the-measurements): with a
  warm 12,000-problem database, opening it and loading data and stats took
  24.02 ms versus 37.25 ms before (median of five, Linux amd64, one Go CPU).
  The [TUI benchmarks](./research/performance.md#reproducing-the-measurements)
  measure catalog work and redraws separately. Neither measures desktop
  startup, display latency or network time.
