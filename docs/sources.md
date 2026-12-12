# Sources

verd shows Problems from more than one problem set in one list. Turn each on or off in Settings (`5`, the **Sources** group) or with `source_cf` / `source_cses` in `config.toml`. Codeforces is on by default; CSES is off.

| Source | What you get | Submitting | Solved marks |
| --- | --- | --- | --- |
| Codeforces | Ratings, tags, statements, Verdict tracking, stats | Browser handoff, or [direct](./submit.md#direct-mode) | From your Submissions |
| [CSES](https://cses.fi/problemset/) | 400 tasks. The topic section (for example "Dynamic Programming") is the tag; the solver count is the popularity. Limits, statement and the example from the task page | Browser handoff to `cses.fi/problemset/submit/<id>/` (CSES needs a login and has no API) | By hand with `m`, or pulled in with `verd sync cses` |

## Using CSES

1. Settings, **CSES**, turn it on. Press `ctrl+r` on a list to load the tasks (24 hours cache, then refreshed on start).
2. CSES tasks appear in the same list as `CSES1068`. Search by name, topic or id. Filter with the **Source** field in the filter modal (`f`) or `src:cses` in the `:` prompt, for example `src:cses +graph`.
3. `enter` opens a task. `e` edits `<workspace>/cses/<id>/main.<ext>`, `t` runs the example and your Custom Tests, `S` stress tests it.
4. `s` copies the Solution and opens the CSES submit page. verd cannot read the verdict there, so press `m` on the task to mark it solved (`m` again clears it).

CSES shows a single example per task, so local runs cover that plus the tests you add. Marks live only in verd's own database. Codeforces stats do not include CSES.

Statements are fetched once and cached. verd waits a second between requests to cses.fi and identifies itself in the User-Agent.

## Sync solved tasks

```sh
verd sync cses     # or just `verd sync` for every provider
```

The first run asks for your CSES username and password (the password is typed hidden and never stored). verd signs in the way the website does, keeps only the session cookie (OS keyring, or a 0600 file next to `credentials.json`), and reads the task list's solved icons. Every solved task becomes a mark. After that `verd sync cses` and `Y` on the Problems list reuse the session without asking; when it expires you are asked again. `verd logout cses` forgets the session.

Sync only adds marks: it never clears one you set with `m`. Tasks you merely tried are not marked. CSES has no API, so this reads the same HTML you see in a browser; if CSES changes it, `verd sync` says what it could not find.

### Adding a provider

The providers in `cmd/verd/sync.go` are for syncing solved marks with an account. A new problem source also needs its own catalog, task details, URL routing and settings. An archive with manual marks does not need an account integration.

## USACO and LeetCode

Neither is implemented. The proposed next source is USACO archive practice: a small reviewed list of finished rounds, links to the original problems, local tests and manual marks. No live USACO support is planned for that first version. LeetCode catalog import and account sync are outside this proposal. See `docs/research/archive-sources.md` in the repository for the comparison, restrictions and acceptance tests.
