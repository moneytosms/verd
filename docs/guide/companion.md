# Open a problem from your browser

**Developer preview.** These tools require the development build, not the v0.8.4 installer. You do not need an extension to open a problem from a URL.

## Try a link first

Enable the source, leave verd running at the problem list and use another terminal:

```sh
verd open https://codeforces.com/contest/1900/problem/A
verd open https://cses.fi/problemset/task/1068/
```

The command talks to the running TUI over its local socket. If a session, editor, dialog or test run is active, verd refuses to interrupt it. Finish what you are doing before trying again.

## When to pair

For copying samples, hiding tags or switching on reader styling, the extension can work on its own. Each tool is off until you enable it.

For **Open in Verd** and optional Codeforces form filling, follow the [installation and pairing guide](https://github.com/moneytosms/verd/tree/main/extension). Only paste the private key into the extension popup. A paired browser can request a matching source handoff for two minutes. Review the problem, compiler and code yourself before you submit. The companion never clicks Submit.

To disable the bridge, set `extension_port` to `0` and restart verd. Rotate the key in Settings to revoke an older pairing.
