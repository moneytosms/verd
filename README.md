<p align="center">
  <a href="https://moneytosms.github.io/verd/"><img src="./assets/logo-anim.svg" width="112" height="112" alt="Verd: the judge’s gavel strikes and turns into an Accepted check mark."></a>
</p>

<p align="center">
  <a href="https://moneytosms.github.io/verd/"><img src="./assets/readme/hero.svg" width="100%" alt="Verd: Codeforces in your terminal. A problem, local tests and a stress-test counterexample."></a>
</p>

<p align="center">
  <a href="https://moneytosms.github.io/verd/"><img alt="Website" src="https://img.shields.io/badge/website-moneytosms.github.io%2Fverd-7aa2f7?labelColor=1a1b26"></a>
  <a href="https://github.com/moneytosms/verd/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/moneytosms/verd?color=9ece6a&labelColor=1a1b26"></a>
  <a href="https://github.com/moneytosms/verd/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/moneytosms/verd/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Go" src="https://img.shields.io/badge/go-1.27-7aa2f7?labelColor=1a1b26">
  <img alt="Platforms" src="https://img.shields.io/badge/linux%20%C2%B7%20macos-9ece6a?labelColor=1a1b26">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-bb9af7?labelColor=1a1b26"></a>
</p>

**verd** is a terminal companion for competitive programming: [Codeforces](https://codeforces.com) and, if you enable it, the [CSES Problem Set](https://cses.fi/problemset/). Find a Problem, read the statement, write the Solution in Neovim, run the samples, hunt for counterexamples and follow the Verdict. You review and submit on the judge’s site by default.

**[Install the CLI](#install)** · [Watch the film](https://moneytosms.github.io/verd/#film) · [Desktop preview](./desktop/README.md#download) · [Chrome and Firefox](./extension/README.md#install-locally) · [VS Code](./vscode/README.md) · [Neovim and LazyVim](./docs/neovim.md#optional-verdnvim-plugin)

<p align="center">
  <img src="./assets/readme/loop.svg" width="100%" alt="The verd loop: pick, read, edit, test, stress, submit.">
</p>

## Why

- **Readable problems.** Press `D` to inspect a diagram, zoom or pan. Direct Kitty and Ghostty sessions can use native pixels. Desktop renders supported math locally.
- **Deliberate practice.** Queue a problem for review, replay a failed test or export a local [stats card](./docs/next-release.md#share-a-stats-card) as SVG, PNG or PDF.
- **Command palette.** Press `ctrl+k`, type a few letters, and run any action or setting. Yes/no settings flip in place. Start here when you wonder what verd can do.
- **Local Verdicts first.** AC, WA, TLE, RE, MLE and CE are decided on your machine, with time and memory per test, before you spend a real submission.
- **Neovim stays Neovim.** It opens in a tmux or herdr split next to verd, or inside verd's own window when you are in neither (`split = "suspend"` hands over the terminal instead). `verd test`, `verd submit` and `verd stress` run from inside Neovim and report in verd's pane.
- **Timed contest sessions.** Replay a finished contest as a virtual run, practice one, or join a live round with real standings. Ratings and tags stay hidden while it runs, and each session ends with a Markdown report. See [Contest sessions](./docs/contests.md).
- **Failures explained.** A wrong answer, crash or sanitizer error says why in plain words, and points at the source line when it can.
- **Stress testing built in.** `gen` and `brute` Templates per language; `S` finds a counterexample, shows the diff, and `w` saves it as the next Custom Test.
- **Your history, used.** Solved marks, per-topic stats, rating chart, and a Problem Picker with a weak-topics preset.
- **Contest search.** On the Contests tab, `/` finds a contest by name, id or problem name, and chips narrow the list to upcoming, past, running or contests you have solved in.
- **More than one provider.** Codeforces is on by default; turn on the [CSES Problem Set](./docs/sources.md) in Settings and browse both in one list, with a Source filter and solved marks you set by hand or pull in with `verd sync cses`. Pick your editor too: Neovim by default, or vim, helix, nano, micro, emacs, VS Code.
- **Offline practice.** Start with a bundled lesson or work from cached statements. Syncing history and submitting need a connection.
- **Review before submitting.** The default handoff copies the solution and opens the judge form. You check the language and submit. Or [let your own browser press Submit](./docs/submit.md#auto-submit) when you submit from the terminal, VS Code, Neovim or Desktop. Direct submit is opt-in and [experimental](./docs/submit.md#direct-mode).

## See it

<p align="center">
  <img src="./assets/readme/screens.svg" width="100%" alt="The Problems list with filter chips and colored ratings and tags; the filter modal with a tag picker; the split Problem view with tests and the selected test input, expected and output; and the Settings tab with a theme gallery.">
</p>

These are real frames rendered by verd's own model (Tokyo Night theme), not mock-ups. Eight themes ship (`terminal`, `tokyo-night`, `dracula`, `catppuccin`, `gruvbox`, `nord`, `one-dark`, `solarized`), switchable live in the Settings tab (`5`), which also edits `config.toml` for you. The mouse works: click tabs, rows, panes and settings, scroll with the wheel, click outside a modal to close it. The Problem view splits when the terminal is at least 100 columns wide; `tab` moves between its panes, and small things (help, diffs, the test manager, a Submission) open in modals you close with `q`.

### Desktop preview

Prefer a window? [Download the unsigned preview](./desktop/README.md#download). Keep the statement beside your code or use **F6** to focus. Adjust pane sizes, fonts and themes. Vim bindings, clangd and Pyright are optional. [Desktop guide](./docs/guide/desktop.md)

[![Verd Desktop showing a sample statement with a formula, diagram and local test results beside the C++ editor](./site/assets/tests.png)](./docs/guide/desktop.md)

*Desktop with sample data. Local results are not official judge verdicts.*

## Install

The installer includes the CLI and terminal UI. For a first problem without an account, run `verd learn --lang python` after installing. [Desktop](./desktop/README.md) and the [browser companion](./extension/README.md) are separate unsigned previews.

**One line** (Linux and macOS, amd64 and arm64):

```sh
curl -fsSL https://raw.githubusercontent.com/moneytosms/verd/main/install.sh | sh
```

It installs the latest release to `~/.local/bin` after checking its SHA-256. Set `VERD_VERSION=v1.0.0` to pin a version or `VERD_INSTALL_DIR` to change the target, and make sure the target is on your `PATH`.

**Other ways**

```sh
go install github.com/moneytosms/verd/cmd/verd@latest   # needs Go
```

Or download a tarball from the [Releases](https://github.com/moneytosms/verd/releases) page and put `verd` on your `PATH`. Packages for the AUR (`verd-bin`) and Homebrew (`moneytosms/tap/verd`) are planned, see [#49](https://github.com/moneytosms/verd/issues/49).

Check it worked with `verd --version`. Update later with `verd update` (or re-run the installer). When a newer release exists, verd also tells you inside the TUI and asks whether to update (`y` updates, `n` or `esc` dismisses). The first launch after an update shows a **What's new** screen with the release notes; `verd update` prints the notes of every release you skipped.

You also need an editor (`nvim` by default), a compiler or interpreter for your languages (`g++`, `gcc`, `python3` by default), and optionally `tmux` or `herdr` for the editor split.

## Quickstart (five minutes)

```sh
verd init                       # writes the config and starter Templates, then offers a guided setup
verd                            # open the TUI
verd --here                     # same, but keep Solutions in the current directory
```

1. **Pick.** On the Problems tab, `/` searches fuzzily and `f` filters by rating, status, sort and tags. `enter` opens a Problem; `4` is the Picker (`w` for your weak topics).
2. **Edit.** Press `e`. Neovim opens beside verd on `~/verd/<contest>/<index>/main.cpp`, created from your Template.
3. **Test.** Press `t` (or just save, `autotest` is on by default). Press `n`/`p` to select a test and `d` for a diff on a failing one.
4. **Manage cases.** Press `a` to add a Custom Test in place, or `T` for the test manager: edit, copy (samples too), delete.
5. **Stress.** Press `S`. The first time, verd creates `gen.cpp` and `brute.cpp` and opens them; fill them in and press `S` again. It runs until it finds a counterexample, and `w` saves it as a Custom Test.
6. **Submit.** Press `s`. The Solution is copied, the submit page opens, and the Verdict streams into the pane. Run `verd pair` once to have your browser fill in the page and submit for you.

**Lost? Press `ctrl+k`.** The command palette fuzzy-runs any action or setting (yes/no settings like the footer flip in place). In Settings, `/` searches every option by name, key and description. `Z` is zen mode: only the statement and tests. Press `?` on any screen for its key list (`/` there searches it). The complete and always-current key reference is [docs/keys.md](./docs/keys.md), which is generated from your bindings.

## Run it from your editor

**VS Code:** the [Verd extension](./vscode/README.md) shows the statement, tests and verdict beside your code.

**Neovim:** see [verd.nvim for stock Neovim and LazyVim](./docs/neovim.md#optional-verdnvim-plugin). The plugin is optional.

verd's TUI is the server. A `verd test`, `verd submit` or `verd stress` started from Neovim talks to the running TUI over a Unix socket and shows up in its pane; with no TUI running it runs headless and prints the result.

```lua
local function verd(cmd)
  vim.cmd("silent write")
  local out = {}
  local function collect(_, data) vim.list_extend(out, data) end
  vim.fn.jobstart({ "verd", cmd, vim.fn.expand("%:p") }, {
    stdout_buffered = true, stderr_buffered = true,
    on_stdout = collect, on_stderr = collect,
    on_exit = function(_, code)
      vim.notify(vim.trim(table.concat(out, "\n")),
        code == 0 and vim.log.levels.INFO or vim.log.levels.WARN, { title = "verd " .. cmd })
    end,
  })
end
vim.keymap.set("n", "<leader>vt", function() verd("test") end, { desc = "verd test" })
vim.keymap.set("n", "<leader>vs", function() verd("submit") end, { desc = "verd submit" })
vim.keymap.set("n", "<leader>vx", function() verd("stress") end, { desc = "verd stress" })
```

More in [docs/neovim.md](./docs/neovim.md).

## Commands

| Command | What it does |
| --- | --- |
| `verd [--here]` | Open the TUI. `--here` keeps Solutions in the current directory (`<dir>/<contest>/<index>/`) instead of the configured Workspace. |
| `verd init [--force] [--no-setup]` | Write the default config, Templates and snippet library, then offer the guided setup (skipped when not in a terminal). |
| `verd learn --lang python` | Start the [offline lesson](./docs/practice.md). |
| `verd redo add FILE`, `verd replay run FILE` | Queue a problem for review or rerun a saved failure. |
| `verd stats export --format svg --output verd.svg` | Export cached progress without profile details by default. |
| `verd setup` | Guided setup: handle, Workspace, language, theme, editor split and submit mode, written into `config.toml`. Safe to re-run. |
| `verd doctor` | Check the config, handle, Workspace, compilers, editor, tmux or herdr and terminal; prints `ok`, `warn` or `fail` for each. Run it first when something does not work. |
| `verd help [command]`, `verd <command> --help` | Detailed help for every command: usage, options, examples and exit codes. Colored on a terminal, plain text when piped, with `NO_COLOR` or `TERM=dumb` (`FORCE_COLOR=1` forces colors). |
| `verd config [path\|keys\|get <key>\|set <key> <value>]` | Print the effective config, or read and change one key. |
| `verd schema` | Print the JSON Schema of `config.toml` for editors such as taplo. |
| `verd completions bash\|zsh\|fish` | Print a shell completion script for commands, config keys, key actions and themes. |
| `verd keys [--json]`, `verd keys set <ctx.action> <key>...`, `verd keys reset <ctx.action>` | List, rebind and reset every shortcut. See [Customizing](./docs/customizing.md). |
| `verd keys presets\|preset <name>\|export\|import <file\|->` | List and apply a preset (`default`, `vim`, `arrows`, `emacs`), or dump and load your bindings as TOML. |
| `verd themes [show <name>]` | List themes, or print an editable `[themes.*]` block. |
| `verd test <file> [-v] [-t NAME]` | Run Sample and Custom Tests; `-v` for full detail, `-t` for one test. Exit `0` only if every test is AC. |
| `verd editorial [--reveal N \| --all] <file\|contest/index>` | Print a problem's editorial with hints withheld until you ask. In the TUI press `H`. See [Editorials](./docs/editorials.md). |
| `verd snippet [--lang L] --list \| --export \| [--copy] <name>` | Print, copy or export (VSCode JSON) library snippets (bfs, dijkstra, modpow, ...). In the TUI press `i`; add and edit your own from Settings. See [Snippets](./docs/config.md#snippets). |
| `verd snippet add\|edit\|rm\|open\|path ...` | Add a snippet from a file or stdin, edit one in your editor, remove your file, open the library folder, print the snippets directory. |
| `verd stress [--iter N] [--time S] [--jobs N] [--batch N] [--multi N] <file>` | Search for a counterexample. Exit `0` only if none was found. `--batch N` runs gen as `gen <seed> <N>` and expects N cases separated by `---` lines. `--multi N` runs N cases per Solution/brute process: both must read `t` then `t` cases, and gen prints one case without `t`. |
| `verd submit <file>` | Submit and track the Verdict. Exit `0` only on Accepted. |
| `verd update [--check]` | Replace verd with the latest release (checksum verified) and print the release notes of every release you skipped; retries transient network errors. `--check` only reports. |
| `verd uninstall [--all\|--keep\|--backup DIR] [--yes]` | Remove verd; delete, back up or keep its config and data. Solutions are never touched. `--yes` skips the confirmation. |
| `verd daily` | Today's pick: an unsolved Codeforces Problem near your rating, from your weak topics when you have any. Same all day. |
| `verd sync [cses]` | Pull your solved CSES tasks into verd as marks. Asks for your CSES login the first time; the password is never stored. |
| `verd login` / `verd logout [cses]` | Save or delete the browser session used by [direct submit](./docs/submit.md#direct-mode). |
| `verd version`, `verd --version` | Print the version and commit. |

Exit codes: `0` success, `1` the thing you asked about failed (WA, counterexample, rejected), `2` verd could not do it (bad input, build error, offline).

## Documentation

New here? Follow the **[Guide](./docs/guide/start.md)** (also at [moneytosms.github.io/verd/guide](https://moneytosms.github.io/verd/guide/index.html)): short chapters with examples for finding problems, testing, stress, submitting, contests, editorials, snippets, customizing and the command line. The pages below are the reference.

| Page | Covers |
| --- | --- |
| [Customizing](./docs/customizing.md) | Set up and restyle verd from the CLI: shortcuts, themes, layout. Written for people and agents. |
| [Configuration](./docs/config.md) | Every config key, languages, Templates, file locations. |
| [Keys](./docs/keys.md) | Key bindings for each screen. |
| [Testing and stress](./docs/testing.md) | Test Runs, Comparison Modes, Custom Tests, stress workflow. |
| [Editorials](./docs/editorials.md) | Where editorials come from, hint-by-hint reveal, offline use. |
| [Contest sessions](./docs/contests.md) | Virtual, practice and live sessions: timer, scoring, hidden ratings. |
| [Sources](./docs/sources.md) | CSES next to Codeforces, the Source filter, manual solved marks, and what USACO would need. |
| [Neovim](./docs/neovim.md) | Plugin setup, split modes and keymaps. |
| [Stats cards](./docs/next-release.md#share-a-stats-card) | Export a local SVG, PNG or PDF from Desktop, the TUI or CLI. |
| [Practice](./docs/practice.md) | Offline lesson, redo queue and failure replay. |
| [Desktop](./desktop/README.md) | Build and verify the Wails bundle for macOS or Linux (preview). |
| [Browser companion](./extension/README.md) | Focus, pairing and Solve in Verd (preview). |
| [CLI API](./docs/cli-api.md) | JSON protocol, safety and benchmarks for local integrations. |
| [Submitting](./docs/submit.md) | Browser handoff, direct mode, `verd login`, risks. |
| [Embedded pane](./docs/embedded-pane.md) | Running Neovim inside verd, known gaps, promotion checklist. |
| [Design decisions](./docs/adr) | Why submit defaults to the browser, why a multiplexer split, why no daemon. |
| [Website](https://moneytosms.github.io/verd/) | The landing page, built from [`site/`](./site). `bash site/publish.sh` builds it and publishes it to the `gh-pages` branch. |
| [Glossary](./CONTEXT.md) | Problem, Solution, Local Verdict, Comparison Mode and the rest. |

## Limits

- Linux and macOS. On Windows, run it inside WSL; native Windows is not supported.
- CSES has no API: no verdict tracking, so solved marks come from `m` or `verd sync cses`.
- Interactive Problems cannot be run locally; verd tells you so and you can still submit.
- Direct submit is experimental and carries account risk. Read [the risks](./docs/submit.md#direct-mode) before turning it on.
- verd is not affiliated with Codeforces or CSES. It reads the public API and statement pages, and respects rate limits.

## Development

```sh
go vet ./... && go test ./...
```

CI runs both on Linux and macOS. Releases are built by GoReleaser when a `v*.*.*` tag is pushed. Issues and specs live in [GitHub Issues](https://github.com/moneytosms/verd/issues).

## License

[MIT](./LICENSE)
