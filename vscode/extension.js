const vscode = require("vscode");
const path = require("node:path");
const { randomBytes } = require("node:crypto");
const cli = require("./cli");
const panel = require("./panel");
const progressPage = require("./progress");

const setting = (name) => vscode.workspace.getConfiguration("verd").get(name);
const solutionFile = /(?:^|[\\/])(\d+|cses)[\\/]([^\\/]+)[\\/]main\.[^\\/.]+$/;

// The Problem a solution belongs to: <contest>/<index>/main.ext or cses/<id>/main.ext.
function problemId(file) {
  const m = file?.match(solutionFile);
  return m && (m[1] === "cses" ? "cses:" + m[2] : m[1] + m[2]);
}

function activate(context) {
  // What the panel shows, per solution file.
  const states = new Map();
  let file, // the solution last looked at; helper files keep it on screen
    job,
    last,
    view,
    general; // output that belongs to no solution
  const diagnostics = vscode.languages.createDiagnosticCollection("verd");
  const status = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
  );
  status.command = "verd.results";
  const clock = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    1,
  );
  clock.command = "verd.contest";
  let session = { active: false }, // the contest or round every verd program shares
    skew = 0, // verd's clock less ours, in seconds
    progressView;

  const state = () => states.get(file);
  function render(keep = true) {
    const s = state() || { tests: [], output: general };
    const doc = vscode.workspace.textDocuments.find(
      (d) => d.uri.fsPath === file,
    );
    view?.webview.postMessage({
      keep,
      skew,
      body: panel.body({
        ...s,
        session,
        busy: job?.label,
        stale: s.run && doc && s.version !== doc.version,
      }),
    });
    if (s.run) {
      status.text = `$(${s.run.verdict === "AC" ? "pass" : "error"}) ${s.id} ${s.run.passed}/${s.run.total}`;
      status.show();
    } else status.hide();
  }
  function print(title, text, actions) {
    const output = { title, text, actions };
    if (state()) state().output = output;
    else general = output;
    render();
  }

  // One verd job at a time. Quick reads, such as searching, do not count.
  async function exclusive(label, work) {
    if (job) {
      const pick = await vscode.window.showWarningMessage(
        "Verd is busy: " + job.label,
        "Stop it",
      );
      if (pick) stop();
      return;
    }
    job = { label };
    vscode.commands.executeCommand("setContext", "verd.busy", true);
    render();
    try {
      return await work();
    } finally {
      job = undefined;
      vscode.commands.executeCommand("setContext", "verd.busy", false);
      render();
    }
  }
  function stop() {
    job?.process?.stop();
  }
  function run(args, options) {
    const process = cli.start(setting("path"), args, options);
    if (job) job.process = process;
    return process.done;
  }
  const api = async (args, options) =>
    cli.result(await run(["api", ...args], options));
  const json = async (args) => cli.result(await run([...args, "--json"]));
  const quick = async (args) =>
    cli.result(await cli.start(setting("path"), ["api", ...args]).done);

  // The solution a command is about, saved to disk.
  async function solution() {
    const active = vscode.window.activeTextEditor?.document;
    const target = problemId(active?.uri.fsPath) ? active.uri.fsPath : file;
    if (!target) throw new cli.VerdError("Open a verd solution first.");
    const doc = await vscode.workspace.openTextDocument(target);
    if (doc.isDirty && !(await doc.save()))
      throw new cli.VerdError("Save the solution first.");
    await look(target);
    return { doc, path: target, state: state() };
  }

  // Show a solution in the panel, reading what verd knows about it.
  async function look(target) {
    if (!states.has(target)) {
      const s = { id: problemId(target), tests: [] };
      // A path of this shape can also be somebody's other project: verd knows
      // which folder is its own. Offline is fine, the rest shows up on use.
      try {
        await refreshTests(s, target);
      } catch (err) {
        if (["missing", "protocol", "workspace"].includes(err.code)) throw err;
      }
      states.set(target, s);
      quick(["problem", s.id]).then(
        (problem) => {
          s.problem = problem;
          if (file === target) render();
        },
        () => {},
      );
    }
    if (file === target) return render();
    file = target;
    render(false);
  }
  async function show(target, line = 1) {
    const doc = await vscode.workspace.openTextDocument(target);
    const at = new vscode.Position(
      Math.max(0, Math.min(line, doc.lineCount) - 1),
      0,
    );
    await vscode.window.showTextDocument(doc, {
      viewColumn: vscode.ViewColumn.One,
      selection: new vscode.Range(at, at),
    });
    if (problemId(target)) await look(target);
  }
  async function openProblem(id) {
    const lang = setting("language");
    const made = await exclusive("Opening " + id + "…", () =>
      api(["edit", id, ...(lang ? ["--lang", lang] : [])]),
    );
    if (!made) return;
    await show(made.path, made.line);
    await vscode.commands.executeCommand("verd.panel.focus", {
      preserveFocus: true,
    });
  }

  // The running contest or round. Quiet: nobody asked, and verd may be missing.
  async function watch(online) {
    try {
      take(
        await quick([
          "contest",
          "status",
          ...(online && session.active && session.mode !== "round"
            ? ["--refresh"]
            : []),
        ]),
      );
    } catch {}
  }
  function take(next) {
    session = next;
    if (next.now) skew = next.now - Date.now() / 1000;
    vscode.commands.executeCommand("setContext", "verd.session", !!next.active);
    tick();
    render();
  }
  function tick() {
    if (!session.active) return clock.hide();
    const now = Date.now() / 1000 + skew,
      { start, end } = session;
    const t = Math.max(
      0,
      Math.round(now < start ? start - now : end ? end - now : now - start),
    );
    const two = (n) => String(n).padStart(2, "0");
    clock.text = `$(watch) ${end && now >= end ? "time is up" : `${now < start ? "in " : ""}${Math.floor(t / 3600)}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`}`;
    clock.tooltip = `${session.name}\n${session.score || ""}`;
    clock.show();
  }
  const ticking = setInterval(tick, 1000);
  const watching = setInterval(() => session.active && watch(true), 60000);

  async function contest() {
    await watch();
    if (session.active) return contestMenu();
    const box = vscode.window.createQuickPick();
    box.placeholder = "Search contests by name or ID";
    box.matchOnDescription = true;
    const refresh = {
      iconPath: new vscode.ThemeIcon("refresh"),
      tooltip: "Update the list from Codeforces",
    };
    box.buttons = [refresh];
    let turn = 0,
      timer;
    async function search(update) {
      const mine = ++turn;
      box.busy = true;
      try {
        const query = box.value.trim();
        const { contests, total } = await quick([
          "contests",
          "--limit",
          "50",
          ...(update ? ["--refresh"] : []),
          ...(query ? ["--query", query] : []),
        ]);
        if (mine !== turn) return;
        box.title = total > 50 ? `50 of ${total}` : undefined;
        box.items = contests.map((c) => ({
          label: c.name,
          description: [
            c.id,
            c.phase,
            c.start && new Date(c.start * 1000).toLocaleString(),
            c.problems && `${c.solved}/${c.problems} solved`,
          ]
            .filter(Boolean)
            .join(" · "),
          alwaysShow: true,
          contest: c,
        }));
      } catch (err) {
        if (mine === turn) {
          box.hide();
          report(err);
        }
      } finally {
        if (mine === turn) box.busy = false;
      }
    }
    box.onDidChangeValue(() => {
      clearTimeout(timer);
      timer = setTimeout(search, 150);
    });
    box.onDidTriggerButton(() => search(true));
    box.onDidAccept(() => {
      const chosen = box.selectedItems[0]?.contest;
      box.hide();
      if (chosen) startContest(chosen).catch(report);
    });
    box.onDidHide(() => {
      turn++;
      clearTimeout(timer);
      box.dispose();
    });
    box.show();
    return search();
  }
  async function startContest(c) {
    let practice = false;
    if (c.phase === "past") {
      const how = await vscode.window.showQuickPick(
        [
          { label: "Virtual", detail: "Against the clock, as it was" },
          { label: "Practice", detail: "The same problems with no time limit" },
        ],
        { placeHolder: c.name },
      );
      if (!how) return;
      practice = how.label === "Practice";
    }
    const made = await exclusive("Starting the contest…", () =>
      api(["contest", "start", String(c.id), ...(practice ? ["--practice"] : [])]),
    );
    if (!made) return;
    take(made);
    await vscode.commands.executeCommand("verd.panel.focus");
  }
  async function contestMenu() {
    const marks = { solved: "$(check) ", attempted: "$(x) " };
    const chosen = await vscode.window.showQuickPick(
      [
        ...(session.problems || []).map((p) => ({
          label: `${marks[p.status] || ""}${p.label}  ${p.name}`,
          description: p.result,
          id: p.id,
        })),
        {
          label:
            session.mode === "round" ? "$(debug-stop) End this round" : "$(debug-stop) End this contest",
        },
      ],
      { placeHolder: `${session.name}: ${session.score || ""}` },
    );
    if (chosen?.id) await openProblem(chosen.id);
    else if (chosen) await contestEnd();
  }
  async function contestEnd() {
    await watch();
    if (!session.active)
      return vscode.window.showInformationMessage("No contest or round is running.");
    const kind = session.mode === "round" ? "round" : "contest";
    const sure = await vscode.window.showWarningMessage(
      `End ${session.name}?`,
      { modal: true, detail: "Its clock stops for good, and verd writes your report." },
      "End it",
    );
    if (sure) await endSession(kind);
  }
  async function endSession(kind) {
    const r = await exclusive("Writing the report…", () => api([kind, "end"]));
    if (!r) return;
    take({ active: false });
    if (!r.report) return;
    vscode.window
      .showInformationMessage(`${r.name}: ${r.score}`, "Open the report")
      .then((open) => {
        if (open)
          vscode.commands.executeCommand(
            "markdown.showPreview",
            vscode.Uri.file(r.report),
          );
      });
  }
  async function round() {
    await watch();
    if (session.active) return contestMenu();
    const size = await vscode.window.showQuickPick(
      [[3, 60], [3, 90], [5, 120], [1, 30]].map(([count, minutes]) => ({
        label: `${count} ${count === 1 ? "problem" : "problems"}, ${minutes} minutes`,
        count,
        minutes,
      })),
      { placeHolder: "A timed round of unsolved problems" },
    );
    if (!size) return;
    const range = await vscode.window.showInputBox({
      prompt: "Ratings and a topic, if you want to choose them",
      placeHolder: "1200-1600 dp. Empty: near your rating, any topic",
      validateInput: (v) =>
        /^\s*(\d{3,4}\s*-\s*\d{3,4})?\s*[a-z][a-z0-9 ,*-]*$|^\s*(\d{3,4}\s*-\s*\d{3,4})?\s*$/i.test(v)
          ? undefined
          : "Write it like 1200-1600 dp",
    });
    if (range === undefined) return;
    const [, min, max, topic] = range.match(/^\s*(?:(\d+)\s*-\s*(\d+))?\s*(.*?)\s*$/);
    await startRound([
      "--count", String(size.count), "--minutes", String(size.minutes),
      ...(min ? ["--min", min, "--max", max] : []),
      ...(topic ? ["--topic", topic.toLowerCase()] : []),
    ]);
  }
  async function startRound(args) {
    const made = await exclusive("Choosing the problems…", () =>
      api(["round", "start", ...args]),
    );
    if (!made) return;
    take(made);
    await openProblem(made.problems[0].id);
  }
  // A problem with many right answers can fail here and still be solved.
  async function roundPass() {
    const { state: s } = await solution();
    const r = await exclusive("Marking…", () => api(["round", "pass", s.id]));
    if (r) take(r);
  }
  async function progress() {
    const s = await exclusive("Reading your history…", () => api(["insights"]));
    if (!s) return;
    if (!progressView) {
      progressView = vscode.window.createWebviewPanel(
        "verd.progress",
        "Verd: Progress",
        vscode.ViewColumn.Active,
        { enableScripts: false, localResourceRoots: [] },
      );
      progressView.onDidDispose(() => (progressView = undefined));
    }
    progressView.webview.html = progressPage.page(
      s,
      randomBytes(16).toString("hex"),
    );
    progressView.reveal();
  }

  async function test() {
    const { doc, path: target, state: s } = await solution();
    last = test;
    await exclusive("Running tests…", async () => {
      const version = doc.version;
      const result = await api(["test", target]);
      const { tests } = await api(["cases", "list", target]);
      Object.assign(s, { run: result, tests: tests || [], version, toldStale: false });
      const found = new Map();
      for (const d of result.diagnostics || []) {
        const from = path.resolve(path.dirname(target), d.file || target);
        const at = new vscode.Position(
          Math.max(0, d.line - 1),
          Math.max(0, (d.column || 1) - 1),
        );
        const item = new vscode.Diagnostic(
          new vscode.Range(at, at),
          d.message,
          { warning: 1, note: 2 }[d.severity] ?? 0,
        );
        item.source = "verd";
        found.set(from, [...(found.get(from) || []), item]);
      }
      diagnostics.clear();
      for (const [from, items] of found)
        diagnostics.set(vscode.Uri.file(from), items);
    });
    if (session.active) watch();
  }

  async function stress() {
    const { path: target, state: s } = await solution();
    last = stress;
    await exclusive("Looking for a failing input…", async () => {
      const { files } = await api(["stress", "files", target]);
      if (files.find((f) => f.kind === "brute")?.untouched) {
        for (const f of files)
          await vscode.window.showTextDocument(vscode.Uri.file(f.path), {
            viewColumn: vscode.ViewColumn.Beside,
            preview: false,
          });
        print(
          "Stress test",
          "Write a slow answer you trust in brute, and check that gen makes valid inputs. Save both, then run the stress test again.",
          [["stress", "Run the stress test"]],
        );
        return;
      }
      for (const f of files)
        await vscode.workspace.textDocuments
          .find((d) => d.uri.fsPath === f.path && d.isDirty)
          ?.save();
      const r = await api(["stress", "run", target]);
      const title =
        {
          limit: "No difference found",
          mismatch: "The answers differ",
          "solution-re": "Your solution crashed",
          "solution-tle": "Your solution ran out of time",
        }[r.kind] || "A helper failed";
      const found = ["mismatch", "solution-re", "solution-tle"].includes(r.kind);
      s.counterexample = found
        ? { input: r.input, expected: r.expected }
        : undefined;
      const parts = [
        `${r.iterations} inputs in ${(r.time_ms / 1000).toFixed(1)} s`,
      ];
      if (r.detail) parts.push(r.detail);
      if (found) parts.push("Input\n" + r.input);
      if (r.kind === "mismatch")
        parts.push("Expected\n" + r.expected, "Your output\n" + r.actual);
      print(title, parts.join("\n\n"), found ? [["addTest", "Save as a test"]] : []);
    });
  }

  async function submit() {
    const { doc, path: target, state: s } = await solution();
    if (s.id.startsWith("0"))
      throw new cli.VerdError("This one is practice only, nothing to submit.");
    const ask = setting("confirmSubmit");
    const passed = s.run?.verdict === "AC" && s.version === doc.version;
    if (ask === "always" || (ask !== "never" && !passed)) {
      const detail = passed
        ? ""
        : s.run && s.version === doc.version
          ? "It does not pass its local tests."
          : "This version has not been tested.";
      const answer = await vscode.window.showWarningMessage(
        "Submit " + s.id + "?",
        { modal: true, detail },
        "Submit",
      );
      if (answer !== "Submit") return;
    }
    const done = await exclusive("Submitting…", () => {
      const live = (text) => print("Submit", text);
      live("Starting…");
      return run(["submit", target], { live });
    });
    if (!done) return;
    const text = [done.text, done.errors].filter(Boolean).join("\n");
    print("Submit", text);
    if (session.active) watch(true);
    const lines = done.text.split("\n").filter(Boolean);
    if (done.code === 0) vscode.window.showInformationMessage(s.id + ": Accepted");
    else if (done.code === 1)
      vscode.window.showWarningMessage(s.id + ": " + (lines.at(-1) || "Not accepted"));
    else if (/auto submit is not connected/.test(text)) {
      const pick = await vscode.window.showWarningMessage(
        "Your browser is not connected, so verd cannot press Submit for you.",
        "Connect it",
      );
      if (pick) pair();
    }
  }

  async function refreshTests(s, target) {
    s.tests = (await quick(["cases", "list", target])).tests || [];
  }
  async function addTest() {
    const { state: s } = await solution();
    const seed = s.counterexample || {};
    s.adding = {
      key: "add" + Date.now(),
      input: seed.input || "",
      expected: seed.expected || "",
    };
    await vscode.commands.executeCommand("verd.panel.focus");
    render();
  }
  async function saveTest({ input, expected }) {
    const s = state();
    const end = (t) => (t === "" || t.endsWith("\n") ? t : t + "\n");
    const saved = await exclusive("Saving the test…", () =>
      api(["cases", "save", file], {
        stdin: JSON.stringify({ input: end(input), expected: end(expected) }),
      }),
    );
    if (!saved) return;
    s.adding = s.counterexample = undefined;
    await test();
  }
  async function deleteTest(name) {
    const { path: target, state: s } = await solution();
    if (!name) {
      const custom = s.tests.filter((t) => t.custom);
      if (!custom.length)
        return vscode.window.showInformationMessage(
          "No tests of your own here. Samples cannot be deleted.",
        );
      name = (
        await vscode.window.showQuickPick(
          custom.map((t) => ({
            label: t.name,
            description: t.input.split("\n")[0],
          })),
          { placeHolder: "Delete a test" },
        )
      )?.label;
      if (!name) return;
    }
    await exclusive("Deleting the test…", async () => {
      await api(["cases", "delete", target, "--name", name]);
      await refreshTests(s, target);
    });
  }

  function pick() {
    const box = vscode.window.createQuickPick();
    box.placeholder = "Search problems by name, tag or ID";
    box.matchOnDescription = box.matchOnDetail = true;
    const refresh = {
      iconPath: new vscode.ThemeIcon("refresh"),
      tooltip: "Update the list from the judges",
    };
    box.buttons = [refresh];
    let turn = 0,
      timer;
    async function search(update) {
      const mine = ++turn;
      box.busy = true;
      try {
        const query = box.value.trim();
        const { problems, total } = await quick([
          "list",
          "--limit",
          "50",
          ...(update ? ["--refresh"] : []),
          ...(query ? ["--query", query] : []),
        ]);
        if (mine !== turn) return;
        box.title = total > 50 ? `50 of ${total}` : undefined;
        box.items = (problems || []).map((p) => ({
          label: p.name,
          description:
            p.id +
            (p.rating ? " · " + p.rating : "") +
            (p.status === "solved" ? " · solved" : ""),
          detail: p.tags?.join(", "),
          alwaysShow: true,
          id: p.id,
        }));
        if (!box.items.length && !query && !update) await search(true);
      } catch (err) {
        if (mine === turn) {
          box.hide();
          report(err);
        }
      } finally {
        if (mine === turn) box.busy = false;
      }
    }
    box.onDidChangeValue(() => {
      clearTimeout(timer);
      timer = setTimeout(search, 150);
    });
    box.onDidTriggerButton(() => search(true));
    box.onDidAccept(() => {
      const chosen = box.selectedItems[0];
      box.hide();
      if (chosen) openProblem(chosen.id).catch(report);
    });
    box.onDidHide(() => {
      turn++;
      clearTimeout(timer);
      box.dispose();
    });
    box.show();
    return search();
  }
  async function open(id) {
    id ||= await vscode.window.showInputBox({
      prompt: "Problem ID or address",
      placeHolder: "1900A, cses:1068 or a problem's URL",
    });
    if (id?.trim()) await openProblem(id.trim());
  }
  async function learn() {
    const { languages = [] } = await quick(["doctor"]);
    const lang =
      setting("language") ||
      (await vscode.window.showQuickPick(
        languages.filter((l) => ["cpp", "c", "python"].includes(l)),
        { placeHolder: "Language for the lesson" },
      ));
    if (!lang) return;
    const made = await exclusive("Opening the lesson…", () =>
      json(["learn", "--lang", lang]),
    );
    if (made) await show(made.path, made.line);
    await vscode.commands.executeCommand("verd.panel.focus");
  }

  async function big() {
    const { path: target } = await solution();
    last = big;
    await exclusive("Timing a large input…", async () => {
      const r = await api(["big", target]);
      print(
        "Large input",
        r.status === "unclear"
          ? "Verd could not work out a large input for this problem. Check the limits by hand."
          : `${r.status === "slow" ? "Too slow" : "Fast enough"}: ${r.time_ms} ms of ${r.limit_ms} ms with ${r.name} = ${r.n}. The answer was not checked.`,
      );
    });
  }
  // Each call opens one more hint.
  async function editorial(all) {
    const { path: target, state: s } = await solution();
    const n = s.hints || 0;
    const r = await exclusive("Reading the editorial…", () =>
      run(["editorial", ...(all ? ["--all"] : ["--reveal", String(n)]), target]),
    );
    if (!r) return;
    s.hints = n + 1;
    const more = /\(hidden: --reveal \d+\)/.test(r.text);
    print(
      "Editorial",
      (r.text || r.errors).replace(/ \(hidden: --reveal \d+\)/g, " (hidden)"),
      more
        ? [
            ["editorial", "Open the next hint"],
            ["editorialAll", "Open everything"],
          ]
        : [],
    );
  }
  async function mark(how) {
    const { state: s } = await solution();
    const r = await exclusive("Marking…", () => api(["mark", s.id, how]));
    if (r) vscode.window.showInformationMessage(s.id + " is " + r.status + ".");
  }
  async function redo() {
    const { items } = await exclusiveOr({}, "Reading the queue…", () =>
      json(["redo", "list"]),
    );
    if (!items?.length)
      return vscode.window.showInformationMessage("Nothing to review.");
    const chosen = await vscode.window.showQuickPick(
      items.map((i) => ({
        label: i.id,
        description: new Date(i.due * 1000).toLocaleDateString(),
        detail: i.note,
        path: i.path,
      })),
      { placeHolder: "Review a solution" },
    );
    if (chosen) await show(chosen.path);
  }
  async function exclusiveOr(fallback, label, work) {
    return (await exclusive(label, work)) || fallback;
  }
  async function redoThis(action) {
    const { path: target, state: s } = await solution();
    const args = ["redo", action, target];
    if (action === "add") {
      const note = await vscode.window.showInputBox({
        prompt: "What to look at next time (optional)",
      });
      if (note === undefined) return;
      args.push("--json");
      if (note.trim()) args.push(note.trim());
    } else args.push("--json");
    const r = await exclusive("Updating the queue…", async () =>
      cli.result(await run(args)),
    );
    if (r)
      vscode.window.showInformationMessage(
        s.id +
          {
            add: " is in your review queue.",
            later: " is postponed.",
            done: " is done.",
          }[action],
      );
  }
  async function replay() {
    const { items } = await exclusiveOr({}, "Reading…", () =>
      json(["replay", "list"]),
    );
    if (!items?.length)
      return vscode.window.showInformationMessage("No saved counterexamples.");
    const chosen = await vscode.window.showQuickPick(
      items.map((i) => ({
        label: i.id,
        description: i.verdict + " · " + i.name,
        path: i.path,
      })),
      { placeHolder: "Inspect a saved counterexample" },
    );
    if (!chosen) return;
    const r = await exclusive("Reading…", () =>
      json(["replay", "show", chosen.path]),
    );
    if (!r) return;
    print(
      `${r.id} · ${r.verdict}`,
      `Input\n${r.input}\n\nExpected\n${r.expected}\n\nYour output\n${r.actual}`,
    );
    await vscode.commands.executeCommand("verd.panel.focus");
  }
  async function snippet() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;
    const ext = path.extname(editor.document.uri.fsPath).slice(1);
    let lang =
      { py: "python", rs: "rust", js: "javascript", cc: "cpp" }[ext] || ext;
    const health = await quick(["doctor"]);
    if (!health.languages?.includes(lang)) lang = health.lang;
    const list = await exclusive("Reading snippets…", () =>
      run(["snippet", "--lang", lang, "--list"]),
    );
    if (!list) return;
    if (list.code) throw new cli.VerdError(list.errors || list.text);
    const chosen = await vscode.window.showQuickPick(
      list.text.split("\n").map((l) => {
        const [, label, description] = l.match(/^(\S+)\s*(.*)$/) || [];
        return { label, description };
      }),
      { placeHolder: "Insert a snippet", matchOnDescription: true },
    );
    if (!chosen) return;
    const r = await exclusive("Reading snippets…", () =>
      run(["snippet", "--lang", lang, chosen.label]),
    );
    if (r?.code) throw new cli.VerdError(r.errors || r.text);
    if (r)
      await editor.edit((e) => e.insert(editor.selection.active, r.text + "\n"));
  }
  async function template(action) {
    const { path: target } = await solution();
    const line = (vscode.window.activeTextEditor?.selection.active.line ?? 0) + 1;
    const r = await exclusive("Saving the template…", () =>
      api(["template", action, target, ...(action === "save" ? [String(line)] : [])]),
    );
    if (!r) return;
    if (action !== "save")
      return vscode.window.showInformationMessage(
        `The ${r.lang} template is restored.`,
      );
    const undo = await vscode.window.showInformationMessage(
      `New ${r.lang} files start with this code.`,
      "Undo",
    );
    if (undo) await template("undo");
  }
  async function sync() {
    const r = await exclusive("Reading your submissions…", () => api(["sync"]));
    if (r)
      vscode.window.showInformationMessage(
        `Synced ${r.handle}: ${r.submissions} new submissions.`,
      );
  }
  async function doctor() {
    const r = await exclusive("Checking…", () => api(["doctor"]));
    if (!r) return;
    print(
      r.healthy ? "Verd is ready" : "Verd needs attention",
      r.checks.map((c) => `[${c.level}] ${c.name}: ${c.detail}`).join("\n"),
    );
    await vscode.commands.executeCommand("verd.panel.focus");
  }
  // It shows a private key and asks a question, so it gets a real terminal.
  function pair() {
    vscode.window
      .createTerminal({
        name: "verd pair",
        shellPath: setting("path"),
        shellArgs: ["pair"],
      })
      .show();
  }

  async function report(err) {
    if (err.code === "stopped") {
      if (state()?.output?.title === "Submit")
        print(
          "Submit",
          "Stopped waiting. This cannot withdraw a submission already made.",
        );
      return;
    }
    if (err.code === "missing") {
      const choice = await vscode.window.showErrorMessage(
        err.message + " Install it, or set its location.",
        "How to install",
        "Settings",
      );
      if (choice === "Settings")
        vscode.commands.executeCommand(
          "workbench.action.openSettings",
          "verd.path",
        );
      else if (choice)
        vscode.env.openExternal(
          vscode.Uri.parse("https://github.com/moneytosms/verd#install"),
        );
      return;
    }
    vscode.window.showErrorMessage("Verd: " + err.message);
  }

  const commands = {
    pick,
    open,
    learn,
    contest,
    contestEnd,
    round,
    roundPass,
    progress,
    test,
    stress,
    big,
    submit,
    addTest,
    deleteTest,
    redo,
    replay,
    snippet,
    sync,
    pair,
    doctor,
    stop,
    editorial: () => editorial(false),
    mark: () => mark("solved"),
    unmark: () => mark("clear"),
    redoAdd: () => redoThis("add"),
    redoLater: () => redoThis("later"),
    redoDone: () => redoThis("done"),
    template: () => template("save"),
    templateUndo: () => template("undo"),
    templateReset: () => template("reset"),
    results: () => vscode.commands.executeCommand("verd.panel.focus"),
    rerun: () => (last || test)(),
  };
  const handle = (fn) => async (value) => {
    // Menus pass a Uri, which is not an argument of ours.
    try {
      return await fn(typeof value === "string" ? value : undefined);
    } catch (err) {
      report(err);
    }
  };
  for (const [name, fn] of Object.entries(commands))
    context.subscriptions.push(
      vscode.commands.registerCommand("verd." + name, handle(fn)),
    );

  const fromPanel = {
    ...commands,
    openProblem,
    editorialAll: () => editorial(true),
    cancelAdd: () => {
      state().adding = undefined;
      render();
    },
  };
  context.subscriptions.push(
    diagnostics,
    status,
    clock,
    vscode.window.registerWebviewViewProvider(
      "verd.panel",
      {
        resolveWebviewView(v) {
          view = v;
          v.onDidDispose(() => (view = undefined));
          v.webview.options = { enableScripts: true, localResourceRoots: [] };
          v.webview.onDidReceiveMessage((m) => {
            if (m.command === "ready") render(false);
            else if (m.command === "saveTest") saveTest(m).catch(report);
            else if (Object.hasOwn(fromPanel, m.command))
              handle(fromPanel[m.command])(m.value || undefined);
          });
          v.webview.html = panel.page(randomBytes(16).toString("hex"));
        },
      },
      { webviewOptions: { retainContextWhenHidden: true } },
    ),
    // vscode://moneytosms.verd/open?url=… from the browser companion. Any page
    // can make such a link: it only prepares a file, never runs or submits one.
    vscode.window.registerUriHandler({
      handleUri(uri) {
        const url = new URLSearchParams(uri.query).get("url") || "";
        if (uri.path !== "/open" || !/^https:\/\/(codeforces\.com|cses\.fi)\//.test(url))
          return report(new Error("That link is not a problem."));
        return openProblem(url).catch(report);
      },
    }),
    vscode.window.onDidChangeActiveTextEditor(follow),
    vscode.workspace.onDidChangeTextDocument((e) => {
      const s = states.get(e.document.uri.fsPath);
      if (s?.run && e.contentChanges.length && !s.toldStale) {
        s.toldStale = true;
        render();
      }
    }),
    { dispose: stop },
    {
      dispose() {
        clearInterval(ticking);
        clearInterval(watching);
      },
    },
    vscode.window.onDidChangeWindowState((w) => w.focused && watch(true)),
  );
  function follow(editor) {
    const target = editor?.document.uri.fsPath;
    const ours = editor?.document.uri.scheme === "file" && !!problemId(target);
    const known = (yes) =>
      vscode.commands.executeCommand("setContext", "verd.solution", yes);
    // The panel is not an editor: focusing it keeps the solution.
    if (editor && !ours) known(false);
    // Nobody asked for anything yet, so a failure here stays quiet.
    if (ours)
      look(target).then(
        () => known(true),
        (err) => known(err.code === "missing"),
      );
  }
  follow(vscode.window.activeTextEditor);
  watch();
  // For the test, which runs in this same process.
  return { state, body: () => panel.body({ tests: [], ...state(), session, busy: job?.label }), session: () => session, progress: () => progressView?.webview.html, saveTest, openProblem, startRound, startContest, endSession };
}

module.exports = { activate, problemId };
