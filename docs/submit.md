# Submitting

`s` in the Problem view (or `verd submit <file>`) sends the Solution to Codeforces and tracks the result. There are three modes, set by `submit_mode`. The same setting applies in the TUI, the CLI, Desktop, VS Code and Neovim.

| | `browser` (default) | `auto` | `direct` (experimental) |
| --- | --- | --- | --- |
| How | Copies the Solution, opens the submit page, you paste and press Submit. | Opens the submit page; the [browser companion](../extension/README.md) fills it in and presses Submit. | verd posts the form itself. |
| Credentials | None. | None. Uses the login already in your browser. | A saved browser session (`verd login`). |
| Risk | None. | Low: one real page, in your browser, each time you submit. Codeforces does not endorse it. | Account risk, see below. |
| Verdict tracking | Yes | Yes | Yes |

To stay in `browser` mode but skip the paste, pair the [companion](../extension/README.md) and enable **Offer manual Codeforces fill**. Choose the matching problem and click **Fill from Verd** within two minutes of the handoff to set the source and language. Check both before pressing Submit yourself. If the page does not expose a compatible editor, use the normal clipboard workflow.

Verdicts are tracked the same way in every mode: verd polls your public `user.status` for a Submission newer than the one it saw before you submitted, and shows `Testing on test 7`, `Accepted`, `Wrong answer on test 2`, and so on. Each update is saved, so the Problem is marked solved without a refresh. In the TUI the status opens in a Submission modal (`q` closes it, tracking continues) and ends with a green `✓ Accepted` or a red `✗ Wrong answer on test N`, plus time and memory. Tracking stops at a final Verdict or after 5 minutes.

## Auto submit

1. Load the [companion](../extension/README.md#install-locally) in the browser where you are signed in to Codeforces or CSES.
2. Close the TUI and run `verd pair`. It shows a port and a private key, waits for the browser, then asks whether the browser may press Submit for you. In the TUI, use **Settings > Pair browser** and set **Submit mode** to `auto`. Desktop has its own key: **Help > Connect the browser extension**.
3. Enter the port and key in the companion's popup and turn on **Auto-submit**.

From then on `s`, `verd submit FILE`, `:VerdSubmit`, **Verd: Submit** in VS Code and **Submit** in Desktop all do the same thing. Your browser opens the submit page, the companion fills the source and language, waits for the site's own check, and presses Submit. Your Solution is copied as well, so you can always finish by hand.

- It submits only what you just submitted from verd, once, within two minutes. Opening a submit page yourself does nothing.
- It never skips or answers a check. If one needs you, complete it in the tab. If it does not pass, the filled form is left for you.
- It stops and says so if you are signed out, the form already has code in it, or the language is not offered.
- On Codeforces the language comes from `cf_compiler_id` (see [Configuration](./config.md#languages)); on CSES, from the file extension.
- CSES has no public results, so the companion reads yours from the page it lands on and verd marks an accepted Problem solved. Keep that tab open until the result appears. In the other modes, check it there and mark the Problem yourself.
- `submit_window = "compact"` is always manual and wins over `auto`.

Turn it off in the popup, or with `verd config set submit_mode browser`. Why it works this way: [ADR 0004](./adr/0004-companion-auto-submit.md).

## Compact window in the CLI and TUI

Use the CLI shipped alongside the [desktop app](../desktop/README.md). In **Settings → Submit**, choose **Judge window → compact**, or run:

```sh
verd config set submit_window compact
```

Press `s` on the Problem or run `verd submit FILE`. The compact option always takes precedence over `submit_mode`, even if you previously chose direct mode. Your Solution goes to the clipboard. The window receives only an official Codeforces or CSES submit URL and an optional remember flag. Sign in, check the account, paste and submit yourself. This flow does not read browser cookies, automatically submit or offer code to the extension. Codeforces polling runs while the window is open. For CSES, mark the Problem solved yourself after judging.

The window starts private. **Remember judge login** (`remember_submit_login = true`) opts into the same separate, per-judge WebKit profile as Verd Desktop where the OS supports it. Older macOS releases may use private windows only. Switching back to private does not delete saved data.

A standalone CLI has no helper pin. If the bundled window is unavailable or cannot start, Verd tells you and uses the configured regular browser. It never runs an unverified helper from PATH. Once a window starts, **Use browser** explicitly opens the normal browser. Closing the window alone does not. If loading fails, use the displayed URL manually. To restore the standard workflow, set `submit_window` to `browser`; confirm `submit_mode` is also `browser` if you want manual submission.

## Browser mode

1. The Solution is copied with the first tool found: `pbcopy` (macOS), `clip.exe` (WSL), `wl-copy` (Wayland), `xclip` or `xsel` (X11). An OSC 52 sequence is also sent for terminals that support it, which works over ssh and tmux.
2. The submit page opens with `open`, `wslview` / `explorer.exe`, or `xdg-open`.
3. Paste, choose the language, submit.

Browser mode cannot preselect the language: the Codeforces submit page takes no language in its URL, so you pick it yourself (Codeforces remembers your last choice). To have verd choose the compiler for you, use auto mode, or direct mode, which send the language's `cf_compiler_id` (see [Configuration](./config.md#languages)).

If no clipboard or opener is found, verd says so and prints the URL.

Why this is the default: Codeforces has no submit API, and Cloudflare blocks password logins from non-browser clients. See [ADR 0001](./adr/0001-browser-submit-default.md).

## Direct mode

> **Experimental. Read this first.**
>
> - Direct mode replays the cookies of a real browser session. Codeforces can treat that as automation. A flagged account can be restricted or banned from contests. verd cannot protect you from that.
> - The saved Cookie header is a login for your account. verd stores it in the OS keyring when one works. Otherwise it writes `~/.config/verd/credentials.json` with mode `0600` and warns you. Anyone who can read it can act as you until the session ends.
> - It can stop working at any time: Cloudflare or Codeforces may change their checks, and verd falls back to the browser when they do.
> - Codeforces does not endorse this. Use it on your own account, sparingly, and not in rated contests unless you accept the risk.

What it does: it fetches the submit page with a Chrome TLS fingerprint, reads the form and compiler list, posts your Solution to `/problemset/submit`, and tracks the Verdict as above. The `ftaa` / `bfaa` fields the page normally fills with JavaScript are sent as placeholders; Codeforces accepted that in testing, but it is a thing that could change.

### Set it up

1. Log in to Codeforces in **Chrome** (the TLS fingerprint imitates Chrome, and the User-Agent must match the browser the cookie came from).
2. Open <https://codeforces.com/problemset/submit>.
3. Open DevTools (`F12`), go to **Network**, and reload the page.
4. Click the first request, `submit` (type `document`).
5. Under **Request Headers**, right-click the `cookie:` value and choose **Copy value**.
6. Save the session, either way:
   - In verd: open the Settings tab (`5`), move to **Submit mode** and choose `direct`. verd asks for the cookie (shown as dots) and then the `user-agent:` value; paste each and press `enter`. Press `L` on that row to paste a new session later.
   - Or run `verd login` and paste the same two values (input is hidden). `verd setup` also offers this when you pick `direct`.
7. Set the mode, unless you chose it in Settings or `verd setup`: put `submit_mode = "direct"` in `~/.config/verd/config.toml`. It applies the next time verd starts.

8. Submit as usual with `s` or `verd submit <file>`.

You can also pipe both values: `printf '%s\n%s\n' "$COOKIE" "$UA" | verd login`.

Terminals limit a pasted line to about 4000 characters. If the paste is cut off, delete cookies you do not need from the header and try again.

`verd logout` deletes the saved credentials from the keyring and from the file.

### When it falls back

Any failure sends you to browser mode for that Submission and tells you why in the status notes. The common reasons:

| Reason shown | What to do |
| --- | --- |
| `not logged in: run verd login` | Run `verd login`. |
| `session expired? run verd login` | The cookie no longer works. Log in again in Chrome and repeat setup. |
| `Codeforces blocked the request (HTTP 403)` | Cloudflare rejected the session or fingerprint. Use browser mode. |
| `cf_compiler_id N is not offered by Codeforces; available: ...` | Set `cf_compiler_id` for that language to one of the listed ids. See [Configuration](./config.md#languages). |
| `Codeforces did not accept the Solution: ...` | Codeforces gave a reason, for example submitting identical code twice. |

Direct mode needs network; offline, `s` refuses before doing anything.
