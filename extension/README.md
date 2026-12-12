# Verd companion · developer preview

No build step, bundler, analytics or account. Each feature starts off. The companion never registers for contests, reads login cookies, clicks Submit, or opens arbitrary URLs in Verd.

## Open a problem without an extension

Leave Verd running and try this in another terminal:

```sh
verd open https://codeforces.com/contest/1900/problem/A
verd open https://cses.fi/problemset/task/1068/
```

This uses the existing Unix socket. Enable the relevant Source in Verd first. A running session, editor, dialog or test run blocks external navigation so it cannot interrupt work.

## Install from this checkout

- **Chromium:** open `chrome://extensions`, enable developer mode, choose **Load unpacked** and select this `extension/` folder.
- **Firefox 121+:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and choose `manifest.json`. A temporary installation disappears on browser restart.
- Reload any Codeforces or CSES problem tabs that predate installation. Pin the popup to choose individual tools.

**No pairing needed:** copy a sample, hide tags until you reveal them, add a rating badge for rated Codeforces problems, or toggle reader styling. Ratings use Codeforces' public problemset, cached for a day. Reminders ask separately for alarm and notification access. They poll the public contest list every six hours and notify once near the selected time while the browser is available. Clicking a reminder opens the contest on Codeforces. Switching them off clears alarms. No live contest content is fetched ahead of start.

## Pair the TUI

1. Run `verd config set extension_port 27184`, or set **Extension port** in Settings. Restart Verd. If the port is busy, choose a different port from 1024 to 65535 in both places. Nothing listens when the setting is zero (default), on a headless command, or after quitting the TUI.
2. In Verd Settings search for **Pair browser**, press Enter twice to rotate the secret and copy it via OSC 52. This replaces the clipboard. Only paste into Verd's extension popup, never a page. If your terminal blocks clipboard escapes, use `verd open` instead.
3. Paste into **Private pairing key** in the popup, choose the same port, and click **Pair**. The first valid connection pins that browser extension origin. Enable **Open in Verd**; choose the button next to a problem title or press **Alt+V**. Supported addresses include Codeforces problemset, contest and Gym problems, plus CSES tasks. Site access restrictions still apply; no authenticated Gym import.
4. For optional source handoff, enable **Offer manual Codeforces fill**. After using `s` in browser mode, check that you are on the correct Codeforces submit form. On a generic problemset submit page, enter the problem code first. Click **Fill from Verd** to fill a matching empty form and the configured Codeforces compiler ID. Review the result and press Submit yourself. Unsupported forms, mismatched targets, a full editor or expired handoffs require normal manual paste.

**Privacy:** The popup stores the pairing key locally, not in browser sync. Verd stores its copy in `browser-pairing.json` in the data directory, with mode 0600. Treat this file as private. Anyone with the paired extension and secret can request the most recent Codeforces browser handoff for two minutes. The process keeps only one matching, single-use offer (at most 1 MiB), never persists it and does not log it. Select **Forget key** to remove it from the browser. Rotate in Verd to revoke the old pairing, or set `extension_port` to 0 and restart to disable the bridge.

## Verification

Run `node --test extension/test.cjs` on Node 20+, then `go test ./internal/bridge ./internal/tui ./internal/config`. The extension itself needs no Node packages. Before distribution, verify both browsers with a clean profile: pairing and re-pairing, port in use, disabled sources, no button on a non-problem page, multiline samples, tag reveal, reader toggle, notifications disabled/enabled, and user-reviewed fill on a blank disposable form. Do not submit as part of testing.
