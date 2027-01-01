# Connect your browser

**Developer preview.** Install the extension separately from Verd 1.0. You do not need an extension to open a problem from a URL.

## Try a link first

Enable the source, leave verd running at the problem list and use another terminal:

```sh
verd open https://codeforces.com/contest/1900/problem/A
verd open https://cses.fi/problemset/task/1068/
```

The command talks to the running TUI over its local socket. If a session, editor, dialog or test run is active, verd refuses to interrupt it. Finish what you are doing before trying again.

## When to pair

For copying samples, hiding tags or switching on reader styling, the extension can work on its own. Each tool is off until you enable it.

Load the unpacked `extension/` directory in Chrome developer mode or temporarily load `extension/manifest.json` in Firefox at `about:debugging`. Reload any open problem tabs. On Codeforces, Focus hides distractions until you press Esc outside a text field.

![Companion controls on a sample problem with a simulated handoff](../../site/assets/companion.png)

Choose **VS Code** to open the problem in VS Code, or **Neovim** to copy a `:VerdOpen` command. For Desktop or the TUI, pair each running client with its own key. Auto prefers the last successful client when both respond, initially Desktop. Pin a destination if you prefer. Nothing starts a closed app.

For **Solve in Verd** and submitting from your editor, run `verd pair` or follow the [installation and pairing guide](https://github.com/moneytosms/verd/tree/main/extension). Only paste the private key into the extension popup. A paired browser can request a matching source handoff for two minutes.

## Submit from your editor

Turn on **Auto-submit** in the popup and agree when `verd pair` asks. When you submit from the terminal, VS Code, Neovim or Desktop, your browser opens the judge's page, fills it in and presses Submit. Without both switches the companion never presses Submit. [Details](../submit.md#auto-submit)

To disable the bridge, set `extension_port` to `0` and restart verd. Rotate the key in Settings to revoke an older pairing.
