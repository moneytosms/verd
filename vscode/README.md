# Verd for VS Code

Open a Codeforces or CSES problem, run its samples, stress test and submit without leaving the editor. The panel shows the statement, your tests and the verdict.

It runs the [verd](https://github.com/moneytosms/verd#install) program, so install that first. This extension needs a verd that has `verd pair`.

## Install

The extension is not in the Marketplace yet. From a checkout, with Node 20 or later:

```sh
mkdir -p dist
(cd vscode && npm run package)
code --install-extension dist/verd-vscode.vsix
```

If VS Code cannot find verd, set **Verd: Path** to its absolute path.

## First problem

Run **Verd: Start the Offline Lesson** from the command palette. It needs no account. Press `Ctrl+Alt+B` (`Cmd+Alt+B` on macOS) to run the tests, fix the solution and run them again.

For a real problem, use **Verd: Choose a Problem**, or **Verd: Open a Problem by ID or URL** with `1900A` or a link.

## Submit from the editor

`Ctrl+Alt+S` (`Cmd+Alt+S`) saves and submits. Until you set up auto submit, verd copies your code and opens the judge's page, and you paste and submit.

To have your browser do that part:

1. Load the [Verd browser extension](https://github.com/moneytosms/verd/tree/main/extension#install-locally).
2. Run **Verd: Connect the Browser for Auto Submit** and enter the port and key it shows in the extension's popup.
3. Turn on **Auto-submit** in the same popup.

Your browser then opens the submit page, fills it in and presses Submit with the login you already have there. If the judge shows a check, the extension waits for it to pass or for you to complete it. On Codeforces the verdict appears in the panel once your handle is set (`verd setup`). On CSES the browser extension reads the result from the page it lands on, so keep that tab open until it appears.

VS Code asks before submitting code that has not passed its local tests. Change this with **Verd: Confirm Submit**.

## Contests and progress

**Verd: Take a Contest** searches Codeforces contests and starts one as a virtual run, as practice, or live. Its clock sits in the status bar and its problems in the panel, and ratings and tags stay hidden until you end it. **Verd: Start a Timed Round** does the same for unsolved problems near your rating. Ending either writes a short report.

**Verd: Show Your Progress** charts your rating and solved problems and lists your topics. Run **Verd: Fetch Your Submissions** first.

## Everything it does

Commands are in the palette under **Verd**: test, repeat, stress test, time a large input, add or delete a test, editorial one hint at a time, mark solved, review queue, saved counterexamples, snippets, templates, fetch your submissions and check the setup.

Running a solution compiles and executes it on your computer, so the extension stays off in untrusted workspaces. In a remote or WSL window, install verd on that side. Auto submit then needs the browser to reach that machine's loopback port.

## Develop

```sh
go build -o /tmp/verd ./cmd/verd
VERD_BIN=/tmp/verd VSCODE_BIN=/usr/share/code/code node vscode/test/run.cjs
```

The test drives a real VS Code with a temporary home directory and never contacts a judge.
