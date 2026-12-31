# Desktop UI checks

The shipped application has no Node dependency. This optional test needs Node 20+ and Chromium. From the repository root:

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" playwright-core@1.50.1
NODE_PATH="$tools/node_modules" CHROME=/absolute/path/to/chromium \
  node desktop/frontend/test/smoke.cjs
```

The script intercepts every request, serves only local frontend assets, and supplies a synthetic Wails bridge. No real accounts, files, contests or submissions are used. Fixture names and scores are illustrative. The native smoke and CLI tests in [desktop](../../README.md) cover other boundaries.

`smoke.cjs` runs every check at once, each in its own browser. Name some to run only those: `smoke.cjs list bench`. `drive.cjs` opens the same page for a script of your own.

With `VERD_UI_CLI` set to a matching, trusted Verd executable and Python 3 on PATH, `smoke.cjs` instead runs the actual CLI against a temporary workspace: a first launch, the offline lesson, a wrong answer, an edit and 3 of 3 accepted. Only the native transport is replaced. The test uses no network and never submits. This does not replace a platform smoke test of WebKit, native dialogs and window lifecycle.
