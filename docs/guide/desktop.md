# Solve in Verd Desktop

[Build the desktop app](https://github.com/moneytosms/verd/tree/main/desktop#build-on-your-own-machine) or use a matching unsigned desktop bundle if listed on the [release page](https://github.com/moneytosms/verd/releases/latest). The standalone CLI installer does not install a window. Keep the bundled tools together.

## Start offline

Open **Help** and check the workspace and your Python 3, C or C++ toolchain. On **Home**, choose **Start in Python** or **Start in C++**, then **Start solving**. Run the starter unchanged. One sample should pass and two should fail. For seven people and three seats per table, what happens to the last person?

Change the calculation and rerun. [The lesson](../practice.md) is local. Open **Settings → Take the tour** to replay the walkthrough without changing your files.

## Give the editor room

The catalog folds away while you code. Drag the divider to adjust the split, or focus it and use arrow keys. Sizes persist; **Settings → Restore defaults** resets them.

| Shortcut | Action |
| --- | --- |
| F4 | Toggle the statement. In a narrow window, press Esc to return to the editor. |
| F6 | Focus the code. |
| Ctrl/Cmd + K | Search problems and commands, anywhere. |
| Ctrl/Cmd + S | Save now. Your code also saves as you type. |
| Ctrl/Cmd + Enter | Save and run local tests. |
| Ctrl/Cmd + Shift + Enter | Open the submit steps. |
| Alt + 1 to 9 | Show that test. |
| Ctrl/Cmd + F | Find and replace. |
| Ctrl/Cmd + = or − | Larger or smaller code. |
| ? | Every shortcut. |

![Verd Desktop with a sample problem, array diagram and C++ editor](../../site/assets/editor.png)

Select a diagram to fit it to the window or inspect actual pixels. Supported formulas render locally; unfamiliar expressions keep their source. Some images still need the original judge page.

## Configure your tools

Choose **Theme** on the rail to preview fifteen themes live. The sliders button beside your file name holds code size, indent, line wrapping and Vim keys. To use another editor, choose **Settings → Open solutions in → Your default app**. If you edit elsewhere, save before switching and check for conflicts before reloading. You can also use [Neovim](../neovim.md).

Code intelligence is optional. Use clangd for C/C++ or Pyright for Python. Choose **When I ask** or **As I type**, then pick a trusted server. A pinned Python server is available to install explicitly. See [requirements and limits](https://github.com/moneytosms/verd/tree/main/desktop) before configuring a custom executable.

## Insert a snippet

Press Ctrl/Cmd + K and pick **Insert a snippet** for the [library](./snippets.md) you use in the terminal.

## Take a problem online

Update the problem list or paste a judge URL into search. **Tests** marks the first value that differs from the expected output, and **Add a test** keeps your own cases beside the samples. **Stress test** tries small random inputs until your answer differs from a slow one you trust. The examples here use sample data, not an official submission.

![A failing local sample in the desktop editor](../../site/assets/tests.png)

For an online problem, select **Submit**. verd copies your saved solution and opens the judge form. Check the account, language and problem before submitting yourself. To have your browser submit for you, pair the extension under **Help** and turn on **Press Submit for me**. [Auto submit](../submit.md#auto-submit) · [Compact window and browser fallback](../submit.md#compact-window-in-the-cli-and-tui)

## Practise against the clock

**Timed practice** on **Home** picks an unsolved problem and starts a limit of 15 to 60 minutes. Choose three or five problems for a round with one clock and penalties. **Progress** keeps your time, runs and result for each one.

**Contests** lists Codeforces contests. Replay a finished one against its own clock, practise it without one, or join a live round. Ratings, tags and your old results for it stay hidden until you end it, and a report is saved with your solutions. The same contest or round shows in the terminal, VS Code and Neovim.

Stuck? **Hints** under the problem's name gives one nudge at a time, starting with what the input limits allow.

## Track progress

Add your Codeforces handle in **Settings**, then open **Progress** for your rating, activity and weakest topics, or to export a card. The totals come from cached Codeforces accepts and CSES solved marks, not local tests. [Choose a format and privacy settings](../next-release.md#share-a-stats-card).
