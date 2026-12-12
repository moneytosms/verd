# Verd's built-in editor

Start solving to open your normal workspace file in the Solution tab. Prefer
another editor? Select the external-editor option in desktop settings. Both
paths work with the same solution and tests.

- Save with **Ctrl/Cmd + S**. Run tests saves pending changes before execution.
- **Ctrl/Cmd + F** opens find and replace. **Tab** indents; **Escape**, then
  **Tab** lets keyboard users move out. Enable Vim in settings for normal,
  insert and visual modes, motions, operators, search, undo and `:w`.
- **Reload** requires confirmation when the editor has unsaved changes. If
  another program has saved the same file, copy your draft before reloading.
- **Review submission** saves and rereads the file. **Copy code** puts its
  contents on the system clipboard, which other apps may be able to read.
  Opening the judge window or browser sends only the official page URL, never
  your code. Select a language, paste and submit on the official page yourself.
  The isolated judge window uses a temporary session by default. Remembered
  sign-in is opt-in where supported. The offline lesson has no submission.

No autosave, browser storage or background code upload. Source is UTF-8 up to
1 MiB. Existing LF and CRLF files keep their line endings; mixed line endings
normalize on edit. See [the CLI protocol](../../docs/cli-api.md). Saves use
a directory lock between Verd processes, a revision check, a synced temporary
file and an atomic rename. An unrelated program ignoring locks may still race
a save in the interval between the final check and rename. Do not have two
programs writing the same file at once.

## Rebuild the locally bundled editor

Normal desktop builds embed the committed JS and CSS. No Node process, CDN
or runtime network is needed. Change `code.js` (editor features), `vim.js`
(optional bindings), `../frontend/editor.js` (integration, save, review) or
`../frontend/editor.css` (layout). Rebuild only when bundle inputs change.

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
optional package. The script bundles CodeMirror 6, stream syntax modes, and
the optional Vim plugin as separate, local ES modules. Unknown extensions use
plain text. It emits third-party notices into both LICENSES.txt and the embedded
editor entry. Commit the rebuilt assets, including removed old chunks.

For a browser smoke test, make `playwright-core` available on Node's module
path and set `CHROME` to a local Chromium executable. Run
`node desktop/editor/test.cjs` from the root. Alternatively, with
`@sparticuz/chromium` available, set `SPARTICUZ=1`. The test uses an
in-memory workspace and mock clipboard and blocks external requests. It
exercises conflicts, editing during a save, Vim motions and write, the focus
escape shortcut and each manual review action. It never contacts a judge.
