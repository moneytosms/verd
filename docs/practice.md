# Practice without an account

## First solve, offline

Run `verd learn --lang python` (or `cpp` / `c`) with a local interpreter or compiler.
Verd creates **One more table**, an original warm-up about seating participants at a club meeting.
It creates a starter, a README and three sample pairs in the reserved `0/First` directory.
Nothing is downloaded or submitted. Running `learn` again adds missing files and keeps existing edits.

For the default workspace and Python:

```sh
verd learn --lang python
file="$HOME/verd/0/First/main.py"
verd test "$file" -v
verd replay show "$file"
```

With a custom workspace, use the path printed by `learn`. The starter intentionally passes **1 of 3** samples.
On the second sample, the starter prints 2 for seven people at tables of three. Where would the seventh person sit?
Change the calculation in your editor, save, then run:

```sh
verd replay run "$file"   # only the previous failure
verd test "$file"         # all three samples
```

A successful replay is evidence for **one input**, not a complete solve. The local lesson has no submit action.
If the compiler or interpreter is missing, try `verd doctor` or switch the tutorial language.

## Keep a contest follow-up

In an open TUI problem with a solution, press **Ctrl+K**, search **redo queue**, and press Enter.
Or use the command shown after a failed `verd test`. For example, after a contest:

```sh
verd redo add "$file" "Handle a final partially filled table"
verd redo
verd redo later "$file"
verd redo done "$file"
```

- **add** puts a solution on the due-now list. Re-adding without a note keeps the old note.
- **later** schedules the next review 1, 3, 7, then 14 days from now. The list is sorted by due time.
- **done** removes the review only. It does not mark a judge problem solved or delete its failure.

Review is explicit. A contest, failed attempt, or session end never launches an editor, runs code or submits on its own.
The same solution file can be tested from the terminal, editor or desktop. Tests and reviews are local, not a second judge.

## What replay keeps

`verd replay` lists the latest saved case per solution in this workspace. For a specific path use
`verd replay show FILE`, `verd replay run FILE` or `verd replay forget FILE`.

A failing test run keeps its **first** judged failure, including input, expected and actual output,
stderr, effective limits, comparison mode and the main source file's SHA-256. A stress mismatch also saves
the seed or inclusive seed range, including multi-case failures that only reproduce together.
A stress crash or timeout with no reference output is unjudged if the corrected program finishes.
Compilation errors and cancellations do not replace the case.

Replay uses the **current** solution, language configuration and, if required, current custom checker.
It uses a private temporary test pair, never reruns the generator and never replaces the saved failure.
As with normal local testing, only run code and checkers you trust. There is no sandbox.
Exit 0 means AC, 1 a completed non-AC run, and 2 an invalid request or setup error.
Append `--json` to any practice command for a versioned result envelope.

## Data and export

The queue, notes and saved failures live in a separate SQLite file in the private
`$XDG_DATA_HOME/verd/practice/` directory (normally `~/.local/share/verd/practice/`).
No solution source is copied. Output and error previews are capped at 64 KiB each.
If the input or expected output exceeds 4 MiB, the source changes during a test, or storage fails,
the previous record may remain. Compare the printed revision before relying on it.
Set `VERD_NO_REPLAY=1` **before starting each Verd process**, including a running TUI,
to disable new failure captures. Existing records remain until forgotten.

```sh
verd redo export "$HOME/verd-practice.json"
```

This writes a private, versioned JSON snapshot of this workspace's review notes and latest saved failures.
It refuses to overwrite any existing file. Non-UTF-8 case data has an additional lossless `raw_base64` field.
Keep the export private: it includes absolute paths, notes, inputs and outputs. It is a data export,
not an executable restore file or a backup of your source code. Back up your workspace separately.
