# Verd's built-in editor

Start solving to open your normal workspace file in the built-in editor. The
caret starts inside `solve` or `main`. Prefer another editor? Select the
external-editor option in desktop settings. Both paths work with the same
solution and tests.

- Changes save 1.2 s after you stop typing, and before switching problem or
  language. Turn **Save while you type** off in settings to save by hand with
  **Ctrl/Cmd + S**. A failed or conflicting save keeps the draft and offers
  **Save again** or **Discard my changes**. **Ctrl/Cmd + Enter** runs tests.
- C, C++, Python, Java, Rust, Go and JavaScript use Lezer grammars, loaded per
  language. Brackets close themselves and indentation follows the syntax.
- Compiler errors and warnings appear under their lines. A message leaves when
  you edit its line.
- **Ctrl/Cmd + F** opens find and replace. **Tab** indents; **Escape**, then
  **Tab** lets keyboard users move out. Enable Vim in settings for normal,
  insert and visual modes (block too: **Ctrl + V**), motions, operators,
  search, undo and `:w`. `:q` returns to the problem list; `:wq`, `:x` and `ZZ`
  save first. Your own mappings go in **Settings**, under the Vim keys switch.
- **Reload** requires confirmation when the editor has unsaved changes. If
  another program has saved the same file, copy your draft before reloading.
- **Submit** saves and rereads the file. **Copy code and open** puts its
  contents on the system clipboard, which other apps may be able to read.
  Opening the judge window or browser sends only the official page URL, never
  your code. Select a language, paste and submit on the official page yourself.
  The isolated judge window uses a temporary session by default. Remembered
  sign-in is opt-in where supported. The offline lesson has no submission.

No browser storage or background code upload. Source is UTF-8 up to
1 MiB. Existing LF and CRLF files keep their line endings; mixed line endings
normalize on edit. See [the CLI protocol](../../docs/cli-api.md). Saves use
a directory lock between Verd processes, a revision check, a synced temporary
file and an atomic rename. An unrelated program ignoring locks may still race
a save in the interval between the final check and rename. Do not have two
programs writing the same file at once.

## Rebuild the locally bundled editor

Normal desktop builds embed the committed JS and CSS. No Node process, CDN
or runtime network is needed. Change `code.js` (editor features), `vim.js`
(optional bindings), `caret.js`, `diagnostics.js`, `grammars/`, `../frontend/editor.js` (integration, save, review) or
`../frontend/editor.css` (layout). Rebuild only when bundle inputs change.

The same command regenerates the separate `../frontend/katex.js` module from
the pinned KaTeX distribution. It includes the license and loads only when
typesetting a statement. Verd uses MathML output, not KaTeX web fonts.

From the repository root, using Node 24 and npm 11:

```sh
cd desktop/editor
npm ci --ignore-scripts --no-audit --no-fund
npm run build
git diff --exit-code -- LICENSES.txt '../frontend/cm-*.js'  # clean rebuild check
cd ../..
go test ./cmd/verd -run TestSourceEditor
```

The lock file pins package versions and tarball integrity. npm needs access to
its registry or a populated cache. Do not omit esbuild's platform-specific
optional package. The script bundles CodeMirror 6, the grammars (C#, Kotlin
and TypeScript use stream modes), and the optional Vim plugin as separate, local ES modules. Unknown extensions use
plain text. It emits third-party notices into both LICENSES.txt and the embedded
editor entry. Commit the rebuilt assets, including removed old chunks.

For a browser smoke test, make `playwright-core` available on Node's module
path and set `CHROME` to a local Chromium executable. Run
`node desktop/editor/test.cjs` from the root. Alternatively, with
`@sparticuz/chromium` available, set `SPARTICUZ=1`. The test uses an
in-memory workspace and mock clipboard and blocks external requests. It
exercises conflicts, editing during a save, Vim motions and write, the focus
escape shortcut and each manual review action. It never contacts a judge.

## Optional code intelligence

In Settings, choose **On demand** or **Automatic**. The default is **Off**.
In **Settings > Language servers**, choose how Verd finds tools:

- **System** detects `clangd` for C/C++ and `pyright-langserver` for Python
  on PATH. See the [clangd installation guide](https://clangd.llvm.org/installation)
  and [Pyright installation guide](https://github.com/microsoft/pyright/blob/main/docs/installation.md).
- **Install Pyright** installs the verified, pinned 1.1.414 package privately
  when you click Install. It requires Node.js 18+ on PATH. It does not run npm
  or modify system packages. Verd does not download tools or upgrade them
  automatically.
- **Custom** lets you choose a trusted executable in the native picker. Use
  the plain or stdio launch mode your server requires. Verd checks the chosen
  executable before starting it.

Ordinary editing, testing and Vim do not require a language server.
Use only trusted language tools and workspaces.

Open **Code help** in the editor or use:

| Command | Shortcut |
| --- | --- |
| Complete the current word | Ctrl+Space |
| Show documentation at the cursor | Shift+F1 |
| Show a call's signature and parameters | Ctrl+Shift+Space |
| Go to definition in this solution | F12 |

Automatic mode also requests suggestions after typing, shows docs on hover,
and requests a signature after an opening parenthesis or comma. Results depend
on server capabilities and available headers or packages. A definition outside
the current document shows only its filename and line; Verd will not open it.
Code intelligence is not a compiler check. The default clangd adapter uses
C11 or C++20 fallback flags and suppresses automatic project configurations,
header insertion and background indexing. It does not reproduce every flag
from a custom toolchain. Python analysis depends on Pyright's local discovery.

Requests pass the current unsaved text (up to 256 KiB) to one local process
over stdio. Replies are capped at 4 MiB and requests time out after eight
seconds. Verd does not execute commands or apply additional edits from
responses. This is not an OS sandbox: the selected language server runs with
your account's local permissions and can inspect includes or imports.

From the desktop directory, run `go test -run TestLanguage .` for protocol
and permission tests. Set `VERD_REAL_LSP=1` and run
`go test -run TestLSPInstalled -v .` with both servers on PATH to exercise
all four commands against live local language servers. As for other desktop
tests, use `-tags webkit2_41` on WebKitGTK 4.1. The editor browser smoke
test uses a deterministic fake language provider, including automatic
parameter hints, untrusted text and switching the feature off.
