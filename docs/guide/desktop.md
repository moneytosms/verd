# Solve in Verd Desktop

[Build the desktop app](https://github.com/moneytosms/verd/tree/main/desktop#build-on-your-own-machine) or use a matching unsigned desktop bundle if listed on the [release page](https://github.com/moneytosms/verd/releases/latest). The standalone CLI installer does not install a window. Keep the bundled tools together.

## Start offline

Open **Setup**. Check the workspace and your Python 3, C or C++ toolchain. Choose **Start offline lesson**, then **Start solving**. Run the starter unchanged. One sample should pass and two should fail. For seven people and three seats per table, what happens to the last person?

Change the calculation and rerun. [The lesson](../practice.md) is local. Open **Settings → Start tour** to replay the walkthrough without changing your files.

## Give the editor room

The catalog folds away while you code. Drag the divider to adjust the split, or focus it and use arrow keys. Sizes persist; **Settings → Restore defaults** resets them.

| Shortcut | Action |
| --- | --- |
| F4 | Toggle the statement. In a narrow window, press Esc to return to the editor. |
| F6 | Focus the code. |
| Ctrl/Cmd + S | Save the file. |
| Ctrl/Cmd + Enter | Save and run local tests. |
| Ctrl/Cmd + Shift + P | Find editor commands, including Reload from disk. |

![Verd Desktop with a sample problem, array diagram and C++ editor](../../site/assets/editor.png)

Select a diagram to fit it to the window or inspect actual pixels. Supported formulas render locally; unfamiliar expressions keep their source. Some images still need the original judge page.

## Configure your tools

In **Settings**, change font size, surface or theme, enable Vim navigation or choose **External (OS)**. If you edit elsewhere, save before switching and check for conflicts before reloading. You can also use [Neovim](../neovim.md).

Code intelligence is optional. Use clangd for C/C++ or Pyright for Python. Choose **On demand** or **Automatic**, then pick a trusted server. A pinned Python server is available to install explicitly. See [requirements and limits](https://github.com/moneytosms/verd/tree/main/desktop) before configuring a custom executable.

## Take a problem online

Refresh the catalog or paste a judge URL into search. Open **Local tests** to compare expected and actual output. The examples here use sample data, not an official submission.

![A failing local sample in the desktop editor](../../site/assets/tests.png)

For an online problem, select the paper plane next to Run. Review the saved solution, copy it, then open the judge form. Check the account, language and problem before submitting yourself. [Compact window and browser fallback](../submit.md#compact-window-in-the-cli-and-tui)

## Track progress

Open **Stats → Export progress** after syncing your history. The totals come from cached Codeforces accepts and CSES solved marks, not local tests. [Choose a format and privacy settings](../next-release.md#share-a-stats-card).
