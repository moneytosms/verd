# Verd companion · developer preview

Submit from your editor through your own browser, read a Codeforces statement without clutter, or send the current problem to Verd. No account, bundler or background daemon. All features start off. The companion never registers for contests, reads login cookies or launches arbitrary commands. It presses Submit only for a solution you just submitted from Verd, and only with Auto-submit on.

## Install locally

Auto-submit needs version 0.3.0 or later: load this checkout's `extension/` directory. The unsigned v1.0.0 preview has the reading tools only: [Chrome](https://github.com/moneytosms/verd/releases/download/v1.0.0/verd-chrome.zip) or [Firefox](https://github.com/moneytosms/verd/releases/download/v1.0.0/verd-firefox.zip) ([checksums](https://github.com/moneytosms/verd/releases/download/v1.0.0/checksums.txt)). If you use a ZIP, extract it. In the steps below, use the extracted folder containing `manifest.json` instead of the checkout’s `extension/` directory.

- **Chrome / Chromium:** in `chrome://extensions`, enable Developer mode, select **Load unpacked**, then choose the `extension/` directory.
- **Firefox 128+:** open `about:debugging#/runtime/this-firefox`, select **Load Temporary Add-on**, then choose `manifest.json`. A temporary installation disappears on browser restart.
- Allow the problem sites you use, pin the extension, then reload existing Codeforces or CSES problem tabs.

For browser-specific ZIPs, run `python3 extension/pack.py` from the checkout. This produces two unsigned development archives in `dist/`, including only runtime assets and the relevant background configuration. Extract the ZIP first for Chrome. No store listing or signing is required for a temporary test.

## Pick your setup

**Browser only.** Turn on **Focus** to reduce Codeforces navigation and side panels while keeping the original statement, samples and countdown. Click **Exit focus** or press **Esc** outside a text field to restore the page. Turn off Focus in the popup to stop applying it to new problems. Reader typography and sample copying also work on CSES tasks. Reader styles only apply to problem pages, not contest listings, standings, blogs or submission forms. Switch Reader off to restore the original styles without reloading. Hide tags and ratings separately on Codeforces. If Focus hides the sidebar, **Show tags** reveals its tags below the title without leaving Focus.

**Submit from your editor.** Run `verd pair` with the TUI closed, enter its port and key under **Terminal** in the popup, and turn on **Auto-submit**. It covers the TUI, `verd submit`, VS Code and Neovim. Desktop has its own key. See [Auto-submit](#auto-submit).

**VS Code.** Choose **VS Code** as the destination and enable **Show Solve in Verd**. The button opens the problem in VS Code through its [Verd extension](../vscode/README.md). No pairing needed.

**Neovim / LazyVim.** Install the repository's Verd plugin. Choose **Neovim · copy :VerdOpen** and enable **Show Solve in Verd**. Clicking **Copy :VerdOpen** or pressing **Alt+V** copies the current problem command for you to paste in Neovim. No pairing or editor listener. Alternatively, use the paired Terminal route with `:terminal verd`.

**Terminal or Desktop.** Pair the clients you want, then enable **Show Solve in Verd**. The button beside a problem title and **Alt+V** use the saved destination. The selector on the page overrides it for that tab until you navigate, change the saved destination or disable Solve in Verd. Revealing tags or changing typography keeps that choice.

- **Auto** checks only paired, running clients. If both reply, it uses the most recent successful destination, initially Desktop.
- **Desktop** and **Terminal** never switch to another client silently. If the client declines the request or times out, check your work before retrying. The extension sends the problem at most once per click. It does not start a closed application.
- A missing connection offers commands you can copy. To use the terminal route without pairing, keep `verd` running and paste this in another terminal:

```sh
verd open https://codeforces.com/contest/1900/problem/A
verd open https://cses.fi/problemset/task/1068/
```

Enable the relevant source in Verd first. Problemset, contest and Gym URLs on Codeforces and CSES task URLs are supported. Site access restrictions still apply. A handoff carries a problem identifier and route, never a copy of the page, cookies or sign-in data.

## Pair a running client

`verd pair` does steps 1 and 2 for the terminal, VS Code and Neovim. They share one key.

1. Set the base port with `verd config set extension_port 27184`, then restart Verd. Alternatively enable browser integration in Desktop. Zero disables the listeners after restart. If the port is occupied, choose a different one from 1024 to 65535.
2. In **Terminal**, search Settings for **Pair browser** and press Enter twice to rotate and copy the key (requires OSC 52). In **Desktop**, open Setup and use the Browser extension pairing control. The keys are independent.
3. Open the extension popup and expand **Manage pairing**. Select the matching client, enter the configured **base** port and paste the key. Click **Pair** and allow local access. The popup saves the key after verifying a signed response. Repeat for the other client if desired. The terminal uses the base port; Desktop uses the next one (65534 if the base is 65535).
4. Use **Check** to test that client. Only one browser origin is pinned per client. Switching browser profiles may require a new key. If upgrading from an older extension without the loopback permission, pair again.

### Auto-submit

When you submit from Verd in auto mode, Verd opens the judge's page and this extension asks the paired client for that one solution. It fills in the source and language, waits for the site's own check, and presses Submit. Codeforces problemset, contest and Gym forms and CSES tasks are supported.

It leaves the page to you when you are signed out, the form already has code in it, the language is not offered, or the check does not pass. It never skips or answers a check. Opening a submit page yourself does nothing. [Setup and limits](../docs/submit.md#auto-submit)

**Manual fill.** With **Offer manual Codeforces fill** on, after submitting in browser mode, verify the problem and language on the Codeforces submit page. On a generic form, enter the problem code first. Click **Fill from Verd** only on a blank form. Review the result and press Submit yourself. Expired offers or unsupported editors require manual paste.

**Privacy and permissions.** The extension runs on Codeforces and CSES. Loopback permission is requested when pairing. The key stays in local extension storage, not browser sync. Verd stores keys in separate mode-0600 files, `browser-pairing.json` and `desktop-browser-pairing.json`, in its data directory. Never paste a key into a webpage. **Forget key** clears the browser copy; rotate in Verd to revoke the old key. A paired client can provide a single matching source offer for two minutes after you submit (at most 1 MiB, memory only).

Optional ratings use the public Codeforces problemset, cached for a day. Reminders ask for separate alarm and notification permissions, refresh the public contest list every six hours and notify once near the selected time while the browser is available. If the browser restarts offline, the companion restores upcoming reminders from the last successful refresh. Clicking a reminder opens the contest on Codeforces.

## Verify before publishing

```sh
node --test extension/test.cjs
go test ./internal/bridge ./internal/tui ./internal/config
go test -run '^$' -bench SignedBridgeOpen -benchmem -count 5 ./internal/bridge
```

`extension/autosubmit.cjs` drives auto-submit in real Chromium against local copies of both forms and a real CLI: `VERD_BIN=/absolute/path/to/verd node extension/autosubmit.cjs`, with `playwright-core` on `NODE_PATH`. It never contacts a judge. Live Codeforces and CSES pages still need a check by hand while signed in.

The benchmark includes request signing, in-memory HTTP validation, dispatch to a no-op handler and response signing. It does not measure browser, network or workspace latency.

Optional clean-profile Chrome fixture: with Node 20+ and `playwright-core` on your Node module path, install the matching Chromium build (`npx playwright-core install chromium`) and run `node extension/smoke.cjs`. It uses offline fixtures and no keys. It also replays the same captured Codeforces 1900A and 1A and CSES 1070 HTML that the Go parsers test, blocking site scripts, form submission and remote resources. On both browsers, manually check these cases before distribution:

- Unpaired: focus keeps the contest clock and samples visible. Esc restores the page. Alt+V does nothing while typing. No buttons on standings or login pages.
- Pair, rotate and forget each client. Deny optional permissions. Check occupied ports, disabled sources and a busy workspace.
- With both paired, send one problem to Desktop, override it to Terminal and confirm Auto remembers Terminal. Close Terminal and verify Auto selects Desktop.
- Check multiline samples, tag reveal, Neovim command copying, reminder timing and user-reviewed fill on a disposable blank form. Do not submit as part of testing.

### What the preview checks cover

| Issue | Automated evidence | Still worth checking by hand |
| --- | --- | --- |
| #65 | Chromium loads the unpacked manifest and exercises popup toggles. | Restart with the extension installed and confirm settings persist. Firefox removes temporary installations on restart. |
| #66 | Go bridge tests cover missing or wrong keys, host and origin checks, replay, key rotation, matching and expiry. | Use the pairing popup and check the message when the base port is occupied. |
| #67 | URL and routing tests cover archive, contest, Gym and CSES; the running TUI test checks a disabled CSES source and the contest route. | Try a real enabled CSES task and Codeforces problem with both clients. |
| #68 | The terminal's one-time handoff is scoped to a matching problem. **Fill from Verd** needs a click. Auto-submit acts on page load only for an auto-mode offer, and a Chromium test covers both forms, the site check and refusals. | Use disposable blank forms, check language and source, never submit. |
| #69–70 | Browser fixtures check both sample formats, multiple CSES examples, Focus, tag reveal, countdown and Reader toggles. | Verify the site's current styles, a rated and unrated problem, and browser clipboard permissions. |
| #71 | Worker tests check offline restart, duplicate suppression and disabled reminders. | Confirm a real OS notification opens the intended contest. |

### Browser preflight evidence

The **Companion preview** PR workflow runs the Node checks and Chromium fixture on Ubuntu 24.04. It archives the two unsigned ZIPs for seven days if those checks pass. These artifacts do not constitute a Firefox sign-off or store release.

A separate Firefox 134 headless preflight used a fresh temporary profile, a synthetic Codeforces contest page and a temporary add-on with seeded preferences. Focus left the countdown visible, Escape restored navigation, Alt+V ignored a text input and an unpaired request offered manual commands. Standings gained no controls. A second run pre-granted loopback access and seeded disposable pairing keys. With both real Go bridge listeners using test callbacks, Auto delivered the canonical contest URL to Desktop; selecting Terminal delivered it there instead. Selecting Neovim copied a command without another bridge handoff.

`extension/firefox.cjs` pairs through the popup, auto-submits to copies of both judges' forms and reads the CSES result in a real Firefox. The same workflow runs it on Ubuntu and macOS. It answers the permission prompt itself.

None of this exercises Firefox's permission prompt, real contest pages, production workspace navigation or store installation. Run the manual steps above in Firefox before distribution.
