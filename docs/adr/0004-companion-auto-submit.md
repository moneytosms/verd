# Auto submit goes through the user's own browser

`submit_mode = "auto"` lets the paired browser companion fill the judge's form and press Submit. It amends [ADR 0001](./0001-browser-submit-default.md), whose default (`browser`) stays. It is the same route CPH and cph-submit take: the editor leaves the Solution on a loopback port and an extension in the user's logged-in browser posts it. No cookies leave the browser, and the site's own check runs in a real page.

What verd does differently from cph-submit:

- verd opens the submit page itself and the extension asks for the Solution once, when that page loads. Nothing polls.
- Requests and replies are signed with a pairing key and the browser origin is pinned, so another local process or page cannot collect or replace a Solution.
- The Solution is offered once, for one Problem, for two minutes.
- The extension never enables a disabled Submit button. It waits for the page's own check and leaves the filled form to the user if that does not pass.

Pressing Submit in verd is the consent for one Submission. It also takes two standing switches: `submit_mode` in verd and **Auto-submit** in the popup. `submit_window = "compact"` is always manual and wins over both.

Without a TUI, `verd submit` and `verd pair` host the bridge for the length of that command, which is how the VS Code and Neovim plugins work with no server. This keeps [ADR 0003](./0003-tui-process-is-the-server.md)'s rule: no daemon.

**Considered Options:** driving a browser with CDP or WebDriver (needs a debug port or a second profile without the login, and Turnstile flags it), replaying cookies (that is `direct`, experimental), a native messaging host (an installer per browser and OS).
