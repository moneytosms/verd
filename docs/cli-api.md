# Verd CLI for local clients

Use `verd api` from an editor or a desktop process. Pass arguments as an
array, not a shell command. Each invocation returns one JSON document on
stdout. It uses the same config, cache, templates, checker and runner as Verd.
No daemon, login or network is required for the first exercise.

```sh
verd api problem 0First
verd api edit 0First --lang python
# Use result.path from edit, including any spaces:
verd api test "$HOME/verd/0/First/main.py"  # example with default workspace
```

`verd api edit ID --short` starts a new file with a few plain lines instead of
verd's full template. `--indent 2`,
`4` or `tab`, given last, sets how those templates are indented. A template of
your own is always used as it is.

The starter deliberately gets 1 of 3 tests right. Correct the division in
the file, run the last command again, and look for 3 of 3. Editing the same
target again keeps your changes.

## Protocol v1

- Exit 0: success. Example:
  `{"schema_version":1,"ok":true,"result":{"problems":[],"total":0}}`.
- Exit 1: a complete result with failing diagnostics or a non-AC verdict.
  **Read the result even on exit 1.** A compile error is a verdict, too.
- Exit 2: no result. Example:
  `{"schema_version":1,"ok":false,"error":{"code":"invalid_arguments","message":"doctor takes no arguments"}}`.

Check the schema version and ignore additional fields. Handle failures using
the code, not the English text. Codes include `invalid_arguments`, `config`,
`store`, `workspace`, `language`, `refresh`, `detail`, `test_setup`, `runner`,
`cancelled`, `source`, `conflict`, `account` and `internal`. Missing or malformed stdout is a transport failure,
not a verdict. Use `verd help api` for human-readable usage.

## Commands

- **list** returns `{total, problems: [{id, source, name, rating, tags, url, status}]}`.
  The total counts all matches, not just this page. Defaults: offset 0,
  limit 50. Pass `--limit 1..500`, `--offset N`, `--source cf|cses`,
  `--status unsolved|attempted|solved`, `--max-rating N` (positive ceilings
  exclude unrated tasks), or `--query TEXT` (literal substring of a name, tag
  or ID, up to 256 bytes, ASCII case-insensitive). This is a local read.
  For a first sync, `verd api list --refresh` checks the configured catalogs
  using Verd's existing 24-hour freshness window. An explicit source refreshes
  only that catalog. On failure retry without refresh for cached data.
  This does not sync submissions; status is derived from cached submissions
  and marks, not from running local samples.
- **problem ID [--rich]** returns the same fields as a single list entry plus
  `statement` (plain text), `time_limit_ms`, `memory_limit_mb`, `interactive`
  and `samples: [{input, output}]`. It uses the local statement cache before
  contacting the judge. The optional `--rich` adds a `rich` array of
  semantic nodes (`kind`, optional `text`, `children`, `url`, `rows`, `cols`).
  The CLI does not fetch these image references. Treat all URLs as untrusted
  and never inject source text as HTML. Consumers should fall back to
  `statement` if the tree is absent, e.g. for the lesson or oversized input.
- **edit ID [--lang LANG]** returns `{id, path, line, lang}`. It prepares the
  solution using the selected or CLI default language, but never opens an
  editor, runs code or submits. The path is absolute; line numbers start at 1.
- **read ID --lang LANG [--expect-path ABSOLUTE_PATH]** returns
  `{path, revision, source}` for an existing solution. The language is required.
  The revision is a lowercase SHA-256 digest of the exact bytes.
- **save ID --lang LANG --revision SHA256 [--expect-path ABSOLUTE_PATH]**
  accepts source on stdin, not the command line, and returns the same shape
  as read with the new revision. Use the exact path and language from edit.
  A path assertion guards against changed config and never selects the file.
  Both commands require regular, non-linked UTF-8 files up to 1 MiB, without
  NULs. On `conflict`, keep your draft and compare with a fresh read. On
  `source`, check input encoding and size. Do not retry with a new revision
  without reviewing the external edits.
- **doctor** returns `{healthy, workspace, handle, lang, languages, checks}`.
  Each check has `level` (ok, warn, fail), `name`, and `detail`. A missing
  Codeforces handle or terminal can fail a check without blocking offline work.
  As with ordinary doctor, the workspace may be created if missing.
- **test FILE** accepts the workspace's canonical `main.EXT` and runs
  headlessly, without waiting for a TUI. Result:
  `{id, path, lang, verdict, passed, total, cached, compile_error, tests, diagnostics, truncated}`.
  Each completed test has `name, verdict, input, expected, actual, stderr,
  time_ms, memory_mb, detail, hint`. Diagnostics are best-effort for the
  current file only: `{file, line, column, severity, message}` with one-based
  positions. `cached` means a compiled binary was reused. Previews are bounded
  (16 KiB per field, 256 KiB shared, 500 test rows, 32 diagnostics); when
  truncated, totals still count every completed test. Use `verd test FILE -v`
  for the human report. Interrupting a request is not a passing verdict.

- **catalog** returns the whole local archive in list order:
  `{revision, tags, rows}`. Each row is
  `[id, source, name, rating, [tag index...], status, solved_count, url]`,
  where status is 0 unsolved, 1 attempted or 2 solved. An empty `url` means
  `https://codeforces.com/problemset/problem/CONTEST/INDEX`. `revision`
  changes when the content does.
- **insights** returns profile stats from the cache: `handle, rating,
  max_rating, rank, streak, max_streak, solved, attempted, submissions,
  ac_rate` (0 to 1), `history` (`contest, rating, delta, at`, oldest first),
  `days` (accepted per local day, last 371 days), `by_rating`, `verdicts`,
  `tags, strengths, weaknesses, band`, up to 20 `unsolved`,
  `synced_at` (Unix seconds, 0 if never) and `lang`, the language most recent
  submissions use (`""` if unknown).
- **cases list FILE** returns `{tests: [{name, custom, input, expected}]}`,
  samples first. A field is cut at 256 KiB, and all fields share 3 MiB; such a
  test has `truncated: true` and should not be saved back. It works offline
  and writes cached samples that are missing.
- **cases save FILE [--name custom-N]** reads `{"input":"...","expected":"..."}`
  from stdin, up to 1 MiB of UTF-8 each. Without a name it creates the next
  custom test. Returns `{name, tests}`.
- **cases delete FILE --name custom-N** returns `{tests}`. Samples cannot be
  saved over or deleted.
- **stress files FILE** creates `brute` and `gen` beside a solution if missing
  and returns `{files: [{kind, path, untouched}]}`. `read` and `save` accept
  `--helper brute|gen` after `--lang NAME` to edit them.
- **stress run FILE [--large]** tries random inputs for up to 20 seconds; `--large`
  gives the generator a `SIZE` 20 times as big. Returns `{kind,
  iterations, time_ms, seed, input, expected, actual, detail, truncated}`.
  `kind` is `limit` (no difference found), `mismatch`, `solution-re`,
  `solution-tle` or `error` (a helper failed).
- **big FILE** times a solution on one made-up input as large as the problem
  allows, and returns `{status, name, n, time_ms, limit_ms, small}`. `small` is
  the smallest input the statement allows, left out when unsure. `status` is
  `fast`, `slow`, or `unclear` when the format could not be worked out or the
  program stopped. The answer is not checked.
- **template save FILE LINE** makes a solution the start of every new file in
  its language. The opening comment is rewritten for each problem and the
  editor starts at the end of `LINE`. **template undo FILE** takes the last
  change back, **template reset FILE** returns to verd's own. Returns
  `{lang, changed}`.
- **snippets LANG** returns `{lang, snippets: [{name, description, code}]}`, the
  built-in library with your own snippets over it.
- **editorial ID** (network, then cached) returns `{status, url, parts:
  [{title, hint, rich}]}` in the order to reveal them. `status` is `ok`,
  `none`, `not-english`, `unsupported`, or `unsplit` when the post covers the
  whole contest and has nothing for this problem alone.
- **contests [--query Q] [--when upcoming|running|past] [--limit N] [--offset N] [--refresh]**
  returns `{total, contests: [{id, name, phase, type, start, duration, url,
  solved, problems}]}`. Times are Unix seconds.
- **contest status [--refresh]** returns the running contest or round, or
  `{active: false}`: `mode` (`virtual`, `practice`, `live`, `round`), `name,
  contest, url, start, end, now, over, score, solved, penalty`, `problems:
  [{id, name, url, status, rating, tags, label, result, minute, wrong, runs,
  green, seconds, passed}]`, and for a live contest `standing`. `end` is 0
  without a limit. `now` is verd's clock, for a countdown. `--refresh` asks
  Codeforces, at most once a minute; `note` says why it could not.
- **contest start ID [--practice]** starts a session and returns the same. An
  upcoming or running contest is taken live. **contest end** ends it, writes
  the report and adds its path as `report`.
- **round start [ID...] [--count N] [--minutes N] [--min R] [--max R] [--topic TAG] [--name NAME] [--start UNIX]**
  starts a timed round, choosing unsolved problems unless given IDs. **round pass
  ID [--undo]** counts a problem by hand. **round status** and **round end**
  work as above.
- **mark ID solved|clear** sets or removes a manual mark and returns
  `{id, status}`. An accepted submission stays solved after `clear`.
- **account HANDLE** saves the Codeforces handle to the config; `""` clears it.
- **sync** fetches submissions and rating for that handle and returns
  `{handle, submissions, rating}`, where `submissions` counts new ones. It
  uses the network and gives up after 55 seconds. Changing the handle
  replaces the cached history on the next sync.

IDs: `1900A`, `cses:1068`, or `0First` (local lesson). Official HTTPS problem
URLs work too. For a live round or gym, use the original URL with **problem**
first so the statement and samples are cached from the right route.

**Trust boundary:** test executes the user's configured tools, solution and
optional checker with local permissions. Never call it directly from untrusted
page data. Require an explicit user action for code execution. Treat text,
including compiler output, as data, not HTML or shell syntax. Do not upload
responses: paths, notes and test output can be private. To suppress new
failure records, set `VERD_NO_REPLAY=1`.

## Reproducing the measurements

```sh
go test -p 1 -cpu 1 -run '^$' -bench 'Benchmark(Lifecycle|SuiteIdentity|CachedTestRun|Compare100K)$' \
  -count=5 -benchtime=500ms -benchmem ./cmd/verd ./internal/runner
```

For the baseline use the same benchmarks on the tree at `30fea96` with only
the new test harness copied over. Omit the two new page queries there, since
that tree has no paginated API. Measurements below are medians of five samples
on Linux amd64, Go 1.27.3, AMD EPYC 9V74, one Go CPU on a shared machine.

| Operation | Before | After | Allocated per operation, before to after |
| --- | ---: | ---: | ---: |
| Open warm DB, load data and stats | 37.25 ms | 24.02 ms | 17.13 MB to 4.98 MB |
| Read entire problem list | 31.76 ms | 21.93 ms | 9.42 MB to 4.97 MB |
| 12-case live suite identity | 366 µs | 73 µs | 829 KB to 10 KB |
| Cached C++ run, one tiny test | 1.67 ms | 1.51 ms | 167 KB to 132 KB |
| Compare 100,000 equivalent tokens, different whitespace | 116.67 ms | 14.33 ms | 35.53 MB to 0 B |
| New first-page query, 50 rows | n/a | 1.62 ms | 47 KB |
| New filtered query, 50 rows | n/a | 20.55 ms | 49 KB |

The catalog has 12,000 synthetic Codeforces tasks and no prior submissions.
These are Go operations, not process startup, UI latency or network timings.
The warm DB excludes initial sync and migration. The comparison benchmark
excludes allocation of the two input strings. Shared-machine timings vary,
especially for child processes and the larger token workload. The cached
C++ ranges overlap, so don't infer a reliable execution-time win from them.
