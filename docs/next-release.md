# Try the next Verd release

This is a development build. The [release installer](../README.md#install)
installs the published CLI, not this preview. Use one checkout for the CLI,
desktop bundle, Neovim plugin and browser companion. You only need the parts
you plan to use.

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
  save it in your editor and run the samples.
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

From this checkout's root, use the Go version in [go.mod](../go.mod).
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
to the absolute path of the preview CLI. Try `:checkhealth verd`,
`:VerdLearn python`, then `:VerdTest` on the saved file.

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
- **Vim keys in the TUI:** `verd keys preset vim` replaces custom bindings.
  Back them up first with `verd keys export > my-keys.toml` and restore with
  `verd keys import my-keys.toml`.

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
