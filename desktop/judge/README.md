# Compact judge window

Use this if you want to stay in Verd while submitting. It opens **the judge's own form** in a small system WebKit window, not a recreation of the form. Choose **Sign in** if needed, then **Return to form**. Check the problem and language, paste your code, and press **Submit** yourself. Closing the window is not evidence of a submission or a verdict.

- **Private window** starts fresh. Closing it does not log out an existing remembered profile.
- **Remember sign-in** lets WebKit keep site data separately for each judge on this OS account. Use the same bundled helper from Desktop, CLI and TUI. Tick the site's own remember option if offered. Expired or session-only cookies may still require another sign-in. No existing browser session is imported.
- **Forget sign-in** in a remembered window clears that judge's local WebKit data and closes the window. Close other judge windows first. This does not revoke other sessions or change your browser. Switching to private mode alone does not clear the stored profile.
- **Use browser** asks Verd to open the original submit URL in your regular browser instead. Prefer this for third-party sign-in, verification challenges, file uploads, or any page the compact window cannot display. Neither credentials nor code are transferred to a browser by this helper.

## Scope and storage

The separate `verd-judge` executable uses no Wails runtime, Go bindings, injected JavaScript, or cookie-reading API. The launch contract is a single canonical HTTPS submission URL with an optional trailing `--remember` flag. The form is not loaded in the privileged editor. A normal close returns 0, a startup error 2, and only a click on **Use browser** returns 3.

Only these initial paths are accepted:

- `https://codeforces.com/contest/{id}/submit/{index}` or `https://codeforces.com/gym/{id}/submit/{index}`
- `https://cses.fi/problemset/submit/{id}/`

The shared policy permits same-origin login, home after login, the original form, and a limited set of result pages. It also accepts an unindexed submit endpoint for the same contest. Query strings and fragments may be used during navigation but not on launch. This is a document navigation policy, **not** a network firewall. Judge scripts and normal web resources are still subject to WebKit's browser security model. Do not trust a compromised judge. No new windows, file chooser, ad hoc certificate trust or script bridge are provided.

Linux uses sandboxed GTK WebKit 4.1. A remembered profile has owner-only data and cache directories below `$XDG_DATA_HOME/verd/judge/` and `$XDG_CACHE_HOME/verd/judge/` (normally `~/.local/share` and `~/.cache`). Only one helper may use a given remembered profile at once. WebKit manages the cookie database, which may contain sensitive unencrypted session data. Do not sync or publish these directories.

macOS 14 and newer use a separate named WebKit data store per judge. Older macOS versions open a private window even when remember is requested. The window title indicates which mode is active. Build with a current macOS SDK (14 or later).

## Verification

Run `sh desktop/build.sh` on the target OS with the [desktop build dependencies](../README.md). This compiles and runs the shared policy suite, then checks the native binary offline. To check the policy alone from this directory:

```sh
cc -std=c11 -Wall -Wextra -Werror -DPOLICY_TEST judge.c policy_test.c -o ./policy-test
./policy-test
```

On Linux, run `sh desktop/judge/layout-test.sh` from the repo root with Xvfb, xauth and dbus-run-session. This separate test binary replaces page loads with a recorder. It checks native controls and the blank WebKit viewport at 730 × 410 for both judges and both modes, including close versus explicit browser fallback. It cannot test the layout of a remote judge form.

The offline tests do not log in, contact a judge, or submit code. Before release on **each target OS**, test a practice problem without submitting:

1. Open a private form. Verify the title and site, keyboard paste and **Return to form**. Check that file selection and unrelated links cannot leave the allowed flow.
2. Choose **Use browser** and verify only the original official URL opens. Closing normally should not open a browser.
3. Opt into a remembered profile on a non-shared machine. Sign in manually if desired. Close, reopen through the bundled CLI/TUI, and check whether that judge retained the session. Verify the other judge and private window remain separate.
4. Use **Forget sign-in** and reopen the remembered profile. It should require sign-in again. A blocked challenge or unsupported upload is a reason to use your browser, never to bypass the site's checks.
