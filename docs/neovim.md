# Neovim and other editors

Neovim is the default and gets the most (pane reuse, `verd test` from inside it). Set `editor` in Settings or `config.toml` to use another: `vim`, `hx`, `nano`, `micro`, `emacs`, `kak`, `code`, `subl`, `zed` or any command. verd passes the line number the way each editor expects. Other terminal editors open in the same split but a second `e` replaces the pane; GUI editors (`code`, `subl`, `zed`) open their own window.

verd edits Solutions in Neovim (`nvim` must be on your `PATH`). How the editor appears is the `split` setting.

## Optional verd.nvim plugin

With Neovim **0.10+** and the matching Verd CLI on your PATH, open the offline lesson with `:VerdLearn python`. Run `:VerdTest` once to see why the starter fails. Edit the Solution, save with `:w`, then run `:VerdTest`. A split shows the expected and actual output for each failure. Compiler diagnostics appear in `:copen`. No server, browser extension, or plugin dependencies are needed.

The plugin lives at the root of this repo, not in a separate package. Install the CLI separately. While testing a development branch, build the CLI with `go build -o ./verd ./cmd/verd` and point the plugin to that binary and the same checkout. Do not mix a development plugin with an older CLI.

### LazyVim and lazy.nvim

Use this as `~/.config/nvim/lua/plugins/verd.lua` in LazyVim, or add the spec to the plugin list passed to `lazy.setup`. For an unreleased local checkout replace `"moneytosms/verd"` with `dir = "/absolute/path/to/verd"`. The keymaps are examples, not defaults. Remove them if you already use that prefix.

```lua
return {
  "moneytosms/verd",
  lazy = false, -- registers commands only; Lua implementation loads on first use
  keys = {
    { "<leader>vp", "<cmd>VerdPick<cr>", desc = "Choose a Problem" },
    { "<leader>vt", "<cmd>VerdTest<cr>", desc = "Test Solution" },
    { "<leader>vr", "<cmd>VerdRerun<cr>", desc = "Repeat local run" },
    { "<leader>vx", "<cmd>VerdStress<cr>", desc = "Stress test" },
    { "<leader>vs", "<cmd>VerdSubmit<cr>", desc = "Submit" },
  },
  -- Optional configuration. Set main explicitly for a local checkout.
  -- main = "verd",
  -- opts = { bin = "/absolute/path/to/verd/verd", save = true, panel = "errors" },
}
```

### Stock Neovim

Point `init.lua` at a local checkout. Neovim discovers `plugin/verd.lua` automatically on startup.

```lua
vim.opt.runtimepath:prepend("/absolute/path/to/verd")
-- Optional; these are the defaults. Omit setup() to load only on first command.
require("verd").setup({
  bin = "verd",      -- executable name or absolute path, not a shell command
  save = false,      -- refuse modified Solutions; true writes before a requested run
  quickfix = true,   -- false leaves the quickfix list untouched
  panel = "always",  -- "errors" for failures only, "never" for notifications
  height = 13,       -- initial output split height in lines
  confirm = true,    -- false submits without asking
})
```

### Inside the editor

| Command | What it does |
| --- | --- |
| `:checkhealth verd` or `:VerdDoctor` | Check CLI compatibility and toolchains. Doctor runs asynchronously. |
| `:VerdLearn [lang]` | Start the offline exercise. Try `python` if you don't have a C++ compiler. |
| `:VerdPick [query]` | Choose among the first 50 matching Problems with Neovim's native selector or your configured picker. Use `:VerdPick!` to refresh the catalog online first. |
| `:VerdOpen 1900A [lang]` | Create or reuse a Solution without overwriting it. Also accepts an official Problem URL, or `cses:1068` when enabled. |
| `:VerdProblem 1900A` | Read the statement and Sample Tests. |
| `:VerdTest` | Test the active Solution. Review expected vs actual, stderr and hints. Use `:cnext` to jump to a compiler diagnostic. |
| `:VerdStress` | Compare with your brute force on random inputs. The first run opens the generator and brute-force files for you to write. |
| `:VerdBig` | Time the Solution on a large generated input. |
| `:VerdAddTest` / `:VerdDeleteTest` | Write or remove a Custom Test. |
| `:VerdEditorial` / `:VerdEditorial!` | Show the next hint / the whole editorial. |
| `:VerdMark` | Mark the Problem solved. |
| `:VerdSnippet` / `:VerdTemplate` | Insert a snippet at the cursor / start new files from this one. |
| `:VerdSync` | Fetch your submissions. |
| `:VerdContest [words or ID]` | Search contests and start one. Alone, it shows the running one with its clock, problems and live rank. `next`, `prev` and `end` move through it and finish it. |
| `:VerdRound [count minutes [1200-1600] [topic]]` | Start a timed round of unsolved problems, three in an hour by default, or name them: `:VerdRound 1900A cses:1068`. `pass` marks the current one, `end` finishes. |
| `:VerdProgress` | Your rating, topics and results. |
| `:VerdRerun` | Repeat the last test or stress run in its original buffer, even from the result split. Never repeats a Submission. |
| `:VerdRedo` / `:VerdReplay` | Open a Solution from the review queue / inspect a stored counterexample without rerunning it. |
| `:VerdRedo add [note]` / `:VerdRedo later` / `:VerdRedo done` | Schedule, postpone or complete a review of the current Solution. |
| `:VerdSubmit` | Confirm before invoking `verd submit` on a saved main Solution. Follows `submit_mode` and shows each status in the split. Cancel is the default; `confirm = false` skips the question. |
| `:VerdPair` | Connect the browser companion so `:VerdSubmit` can [submit for you](./submit.md#auto-submit). |
| `:VerdResults` / `:VerdStop` | Reopen the latest output / interrupt the local client. Stopping tracking does not withdraw a Submission. |

Runs use argument lists, not a shell. No global keymaps, background listeners, or tests on save. The plugin keeps one job active and reuses one read-only split without stealing focus. Press `q` in that split to close it. The panel setting controls when run output opens a split. An existing output split always updates, and explicit reading commands like `:VerdProblem` open it regardless. Like the CLI, testing and stress testing execute code locally. Only run Solutions and helpers you trust. Open a Problem sent to your existing Verd TUI with `e`, or use `:VerdOpen` directly in a standalone editor.

To show a running contest's clock and score in your statusline, add `%{v:lua.require'verd'.status()}`. It is empty when nothing is running and never starts a process.

If `:checkhealth verd` can't find the binary, check `:echo exepath('verd')` in that Neovim process, not only in your shell. If a build tool is missing, use `:VerdDoctor` to identify it. Choose an installed language or update your Verd configuration. For older CLIs without API v1, use the plugin-free mappings below.

From the repository root, run `nvim -u NONE -i NONE --headless -l nvim/tests/smoke.lua` for an isolated fake-CLI check (never contacts a judge). For a real offline check with Python 3 and GCC, build the CLI at the repository root and run `VERD_BIN="$PWD/verd" nvim -u NONE -i NONE --headless -l nvim/tests/offline.lua`. It uses a temporary workspace and tests a failing starter, a saved counterexample, a passing fix, review scheduling and a real compiler error.

`python3 nvim/tests/bench.py` measures command registration, first Lua load and warm formatting of 50 tests across 40 fresh Neovim processes. It excludes editor process startup, CLI work and screen drawing.

## Split modes

| `split` | Behavior |
| --- | --- |
| `auto` (default) | tmux if you are in tmux, else herdr if you are in herdr, else Neovim embedded in verd's window. |
| `tmux` / `herdr` | Force that multiplexer. Neovim opens in a split pane next to verd. verd must be running inside it; otherwise it falls back to `suspend`. Changing `split` in Settings applies at once. |
| `suspend` | verd hands the terminal to Neovim and resumes when you quit. Pick this if the embedded pane misbehaves in your terminal. |
| `embedded` | Neovim is drawn inside verd's own window, even inside tmux or herdr. See [Embedded pane](./embedded-pane.md). |

A new split opens without taking focus. Pressing `e` again reuses the open Neovim (`:edit` at the right line) instead of opening a second pane, and moves focus to it (in herdr by focusing the pane to the right of verd's, as herdr can only focus by direction). verd talks to it over a `--listen` socket in the runtime directory.

## Plugin-free commands from inside Neovim

`verd test`, `verd submit` and `verd stress` take a Solution path. If the verd TUI is running they are handed to it and the run appears in its pane; otherwise they run headless and print. Either way the exit code is `0` on success, `1` on a failing result, `2` on an error.

You do not need any plugin. Plain jobs are enough.

### Copy-paste keymaps

Put this in `init.lua` or a file under `lua/config/`. It saves the file, runs the command in the background, and reports the output as a notification (a warning when the exit code is not `0`).

```lua
local function verd(cmd)
  if cmd == "submit" and vim.fn.confirm("Submit via Verd?", "&Cancel\n&Submit", 1) ~= 2 then return end
  vim.cmd("silent write")
  local out = {}
  local function collect(_, data) vim.list_extend(out, data) end
  vim.fn.jobstart({ "verd", cmd, vim.fn.expand("%:p") }, {
    stdout_buffered = true,
    stderr_buffered = true,
    on_stdout = collect,
    on_stderr = collect,
    on_exit = function(_, code)
      vim.notify(
        vim.trim(table.concat(out, "\n")),
        code == 0 and vim.log.levels.INFO or vim.log.levels.WARN,
        { title = "verd " .. cmd }
      )
    end,
  })
end

vim.keymap.set("n", "<leader>vt", function() verd("test") end,   { desc = "verd test" })
vim.keymap.set("n", "<leader>vs", function() verd("submit") end, { desc = "verd submit" })
vim.keymap.set("n", "<leader>vx", function() verd("stress") end, { desc = "verd stress" })
```

`verd submit` stays running until the Verdict is decided, so the notification arrives when judging finishes.

### Prefer a terminal split?

```lua
vim.keymap.set("n", "<leader>vT", function()
  vim.cmd("silent write")
  local file = vim.api.nvim_buf_get_name(0)
  vim.cmd("botright 12new")
  vim.fn.termopen({ "verd", "test", file })
end, { desc = "verd test (terminal)" })
```

## Notes

- Only one TUI runs per user; a second `verd` refuses to start and names the socket.
- The Solution path must be inside your `workspace`. Outside it, `verd test` exits `2`.
- With no TUI running, the commands still work, so the same keymaps are usable in a plain Neovim session.
