# Desktop UI checks

The shipped application has no Node dependency. This optional test needs Node 20+ and Chromium. From the repository root:

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" playwright-core@1.50.1
NODE_PATH="$tools/node_modules" CHROME=/absolute/path/to/chromium \
  node desktop/frontend/test/smoke.cjs
```

For headless Linux without a local browser, also install `@sparticuz/chromium@133.0.0` in that temporary prefix and set `SPARTICUZ=1` instead of `CHROME`. Set `SCREENSHOTS` to an output directory for visual checks.

The script intercepts every request, serves only local frontend assets, and supplies a synthetic Wails bridge. No real accounts, files, contests or submissions are used. Fixture names and scores are illustrative. The native smoke and CLI tests in [desktop](../../README.md) cover other boundaries.

The benchmark measures filter dispatch through forced layout of a 50-row page, including the fixture's local 10,000-row scan. It runs 10 warmups followed by 100 measurements. It excludes typing debounce, network, Go, WebKit, rasterization and OS startup. Asset bytes are for the embedded HTML/CSS/JS, with per-file gzip size shown for comparison only. Desktop uses the uncompressed assets.

For a second pass, set `VERD_UI_CLI` to a matching, trusted Verd executable and have Python 3 on PATH. The same script then runs the actual CLI against a temporary workspace, opens the offline lesson and checks that editing and saving the starter changes the local verdict from WA to 3/3 passed. Only the native transport is replaced. The test uses no network and never submits. This does not replace a platform smoke test of WebKit, native dialogs and window lifecycle.
