# Which source should verd add next?

Research note, 12 December 2026. **Proposal only.** [Supported sources](../sources.md) are still Codeforces and CSES.

## Pick USACO archive practice first

A useful first version lets someone practise a past round's problems with their existing editor, tests and workspace. Start with **one finished, published, standard-I/O round**. A small, reviewed index of official links and local tests works without a new account, a crawler or any background requests. Do not build another live contest integration here.

| Source | First useful experience | Main constraint | Recommendation |
| --- | --- | --- | --- |
| USACO | Filter archived tasks by division, open the original, edit locally, run personal test cases, mark solved | Older file-based tasks and partial scoring do not fit the current runner exactly | Pilot the published February 2025 Bronze set, then add reviewed rounds |
| LeetCode | Open a user-saved URL, run the user's own driver and tests locally | Automated collection is restricted, and many problems require typed function or class harnesses | No catalog or account sync. Treat a local bookmark as a separate feature, not full provider support |

### Evidence and limits

- USACO's [February 2025 final results](https://usaco.org/index.php?page=feb25results) link separately to each archived problem, its test data and its solution. They also describe practice submission in analysis mode. [Problem 1491](https://usaco.org/index.php?page=viewproblem2&cpid=1491) explicitly specifies standard input and output. No problem text or official cases need to ship with verd.
- [USACO's instructions](https://usaco.org/index.php?page=instructions) document a switch from named files to stdin/stdout in December 2020. Check each task, not just its year. Partial scores and non-unique answers mean that matching the user's tests is not proof of a judge score. A local pass should never automatically set a solved mark.
- The same instructions restrict templates and outside references during active contests. [Contest windows](https://usaco.org/index.php?page=contests) can outlast a participant's timer. Only allow entries sourced from a **published final-results page** after the entire event closes. Do not infer eligibility from a date or the user's own finish time.
- USACO provides web pages and downloads. The reviewed materials did not establish a supported third-party catalog API or blanket permission to mirror them. Keep archive ingestion manual and metadata-only. Recheck current rules and access permissions before adding any remote fetching, caching of statements or bulk data import.
- [LeetCode's terms](https://leetcode.com/terms/) prohibit scraping and crawling. An internal web endpoint is not a supported integration contract. [LeetCode's own testing guide](https://support.leetcode.com/hc/en-us/articles/32442719377939-How-to-create-test-cases-on-LeetCode) describes typed arguments, custom data structures and sequences of class calls. Even a permitted data feed would need a separate runner design. Do not repurpose CSES credentials, browser sessions or the extension to retrieve tasks or submissions.

## A small, testable USACO slice

1. **Off by default.** Add a `source_usaco` switch in config and Settings. On enable, read a versioned local manifest of reviewed entries, not the latest contest index. With it off there should be no USACO network or startup work.
2. **Keep identity stable.** Add `SourceUSACO = "usaco"` to [source dispatch](../../internal/cf/source.go). Use `ContestID = cpid`, `Index = "usaco"`; for example, `USACO1491` lives under `<workspace>/usaco/1491/`. Keep the contest season and division as tags, not as a fabricated Codeforces rating. [Workspace paths](../../internal/workspace/workspace.go) already use source-specific directories.
3. **Open a local task card.** Show division, round, input mode and a link to read the official statement in the browser. Use the existing editor and Custom Tests. Explain how to add the first test when none exist. A browser-opening action is explicit; no HTML or solution fetch on selection.
4. **Respect source boundaries.** Register both catalog and detail behavior in [refresh](../../internal/refresh/refresh.go) so the fallback never sends a USACO ID to Codeforces. Use [SaveSource](../../internal/store/store.go) only after validating a complete manifest, because it replaces the source's rows. A bad update must leave the last good list, marks and tests intact.
5. **Keep judging manual.** [Submit URL dispatch](../../internal/submit/submit.go) currently has a CSES special case and a Codeforces default. Add an explicit practice-page route for this source in both CLI and TUI; never send code automatically, poll Codeforces, or start a contest session. Reuse `m` for local marks. No provider in [credential sync](../../cmd/verd/sync.go) is needed.

Example manifest entry, with the official page URL derived from the numeric ID rather than loaded from an arbitrary URL:

```json
{"version":1,"tasks":[{"cpid":1491,"round":"2025-02","division":"bronze","slot":1,"results":"feb25results","io":"stdio"}]}
```

The manifest is a reviewed build input, not a free-form URL loader. Validate unique positive IDs, known divisions, round and slot, and a reviewed results-page key. Resolve only to the official USACO origin. Support only standard-I/O, deterministic-output tasks in the first set. Display a clear unsupported state for legacy file I/O or special checkers instead of returning a misleading local verdict.

## Merge checks for a future implementation

Use synthetic manifests and original local test cases in CI. Do not rely on an online judge in automated tests.

- A fresh install shows only existing defaults. The new setting enables `src:usaco`; turning it back off hides entries without deleting work.
- Codeforces 1491A, CSES 1491 and USACO 1491 stay distinct in selection, cache, paths, status, stats and contest lists. Verify after a Codeforces refresh and a restart.
- From a clean workspace, open an archived entry, edit, add a custom test, run it, reopen offline and toggle its mark. An injected browser opener records exactly the expected public URL. No login, background polling, automatic submission or automatic solved mark.
- An invalid or duplicate record, an unknown review key, a non-archive task and a file-based task fail closed. A complete manifest update preserves other sources and all user work.

**Follow-up only:** if authorized, support user-imported local test pairs with size limits and per-task I/O validation. Keep official datasets and solutions out of releases. Revisit LeetCode only with an approved data source and a defined harness for each supported language.
