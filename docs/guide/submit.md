# Submitting

`s` in the Problem view, or `verd submit main.cpp`, opens a handoff by default. You still need to submit on the judge’s site.

## Browser mode (default)

Nothing to set up and no credentials.

1. verd copies the solution to the clipboard (`pbcopy`, `clip.exe`, `wl-copy`, `xclip` or `xsel`, plus an OSC 52 escape that works over ssh and tmux).
2. It opens the problem's submit page in your browser.
3. You paste, pick the language and press Submit.
4. verd watches your submissions and shows `Testing on test 7`, then `Accepted` or `Wrong answer on test 2`, with time and memory. The status opens in a modal (`q` closes it, tracking goes on) and the problem is marked solved without a refresh.

```sh
verd submit ~/verd/1900/A/main.cpp   # copies, opens the page, then prints each status
echo $?                              # 0 only if the submission was Accepted
```

Tracking stops at a final verdict or after five minutes. Submitting needs a connection; offline verd says so instead of guessing.

## Auto submit

Press `s` and your own browser does the rest: it opens the submit page, fills in the code and language, and presses Submit with the login you already have.

```sh
verd pair          # shows a port and key for the browser extension
```

Load the [browser extension](./companion.md), enter the port and key in its popup and turn on **Auto-submit**. It works the same from the terminal, `verd submit`, [VS Code and Neovim](./editors.md). Desktop pairs under **Help**. If the site asks for a check, the extension waits for it. [How it works and when it stops](../submit.md#auto-submit)

## Compact judge window

Desktop’s **Review submission** can open the judge in a dedicated window. To use it from the terminal, run the CLI bundled with Desktop and choose **Settings → Judge window → compact**. The standalone CLI falls back to your regular browser. Sign in, check the form and submit yourself. Remembering the judge login is optional and separate from direct mode. [Window requirements and privacy](../submit.md#compact-window-in-the-cli-and-tui)

## Direct mode (experimental)

verd posts the form itself and picks the compiler for you. It replays a real browser session, so Codeforces can treat it as automation and a flagged account can be restricted. Read the risks first in [Submitting](../submit.md#direct-mode), then:

```sh
verd login                       # paste the Cookie header and User-Agent (hidden)
verd config set submit_mode direct
```

Any failure falls back to browser mode for that submission and says why. `verd logout` deletes the saved session.

## CSES

CSES has no API, so submitting opens the CSES page (auto submit fills and sends it there too) and you mark the task solved yourself with `m`, or pull your solved tasks in with `verd sync cses`. See [Finding problems](./problems.md#other-sources).

Next: [Contests and sessions](./contests.md).
