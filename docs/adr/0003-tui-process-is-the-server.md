# The TUI process is the server; no daemon

`verd test` / `verd submit` invoked from Neovim talk to the running TUI over a Unix socket and run headless in-process when no TUI is running. We chose this over a background daemon so there is one process lifecycle to manage and nothing left running after the user quits.

## Browser companion

An extension cannot use the Unix socket directly. The optional bridge binds only to IPv4 loopback while the TUI runs, or for the length of one headless `verd submit` or `verd pair`; the default is off. It checks the exact host, a pinned extension origin, a timestamped message signature and a one-use nonce. Requests cannot supply a shell command, a local path or a URL to fetch. Handed-off source stays in memory and can be claimed once, only for the matching problem within two minutes. The extension submits only in the opt-in auto mode of [ADR 0004](./0004-companion-auto-submit.md). The native `verd open` command uses the existing Unix socket instead, without enabling HTTP. See the [companion guide](../../extension/README.md).
