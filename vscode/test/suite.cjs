const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const vscode = require("vscode");
const { problemId } = require("../extension");

const dir = process.env.VERD_TEST_DIR;
const config = () => vscode.workspace.getConfiguration("verd");
const set = (k, v) => config().update(k, v, vscode.ConfigurationTarget.Global);
const run = (name, ...args) =>
  vscode.commands.executeCommand("verd." + name, ...args);
async function until(test, what) {
  for (let i = 0; i < 200; i++) {
    if (await test()) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  assert.fail("Timed out: " + what);
}
async function replace(doc, text) {
  const edit = new vscode.WorkspaceEdit();
  edit.replace(
    doc.uri,
    new vscode.Range(0, 0, doc.lineCount, 0),
    text,
  );
  await vscode.workspace.applyEdit(edit);
}

exports.run = async () => {
  assert.equal(problemId("/w/1900/A/main.cpp"), "1900A");
  assert.equal(problemId("C:\\w\\1900\\E2\\main.py"), "1900E2");
  assert.equal(problemId("/w/cses/1068/main.cpp"), "cses:1068");
  for (const other of ["/w/1900/A/gen.cpp", "/w/src/app/main.py", undefined])
    assert(!problemId(other));

  // macOS starts it in the background, and there activeTextEditor stops following what is opened.
  if (process.platform === "darwin") {
    execFileSync("open", ["-a", path.resolve(vscode.env.appRoot, "../../..")]);
    await until(() => vscode.window.state.focused, "VS Code in front");
  }

  await set("path", process.env.VERD_BIN);
  await set("language", "python");
  const ext = vscode.extensions.getExtension("moneytosms.verd");
  const app = await ext.activate();
  const commands = await vscode.commands.getCommands(true);
  for (const { command } of ext.packageJSON.contributes.commands)
    assert(commands.includes(command), command);

  // The offline lesson: a failing starter, its counterexample, then the fix.
  await run("learn");
  const doc = vscode.window.activeTextEditor.document;
  const file = path.join(dir, "verd", "0", "First", "main.py");
  assert.equal(doc.uri.fsPath, file);
  await run("test");
  assert.equal(app.state().run.passed, 1);
  assert.match(app.body(), /1 of 3 passed/);
  assert.match(app.body(), /One more table/);
  await replace(
    doc,
    "n, k = map(int, input().split())\nprint((n + k - 1) // k)\n",
  );
  assert(doc.isDirty);
  await run("test"); // saves first
  assert(!doc.isDirty);
  assert.equal(app.state().run.verdict, "AC");

  // A test of your own, with output that must stay text.
  await run("addTest");
  assert.match(app.body(), /New test/);
  await app.saveTest({ input: "9 4", expected: "<img src=x onerror=alert(1)>" });
  assert.equal(app.state().run.passed, 3);
  assert(!app.body().includes("<img"));
  assert(app.body().includes("&lt;img"));
  await run("deleteTest", "custom-1");
  assert.equal(app.state().tests.length, 3);

  // An unwritten brute is opened; a written one finds the bug.
  await run("stress");
  await until(
    () => vscode.window.visibleTextEditors.some((e) => /brute\.py$/.test(e.document.fileName)),
    "brute.py",
  );
  const folder = path.dirname(file);
  fs.writeFileSync(path.join(folder, "gen.py"), "import sys\ns = int(sys.argv[1])\nprint(s % 9 + 1, s % 4 + 1)\n");
  fs.writeFileSync(path.join(folder, "brute.py"), "n, k = map(int, input().split())\nprint(-(-n // k))\n");
  await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
  await replace(doc, "n, k = map(int, input().split())\nprint(n // k)\n");
  await run("stress");
  assert.equal(app.state().output.title, "The answers differ");
  await run("addTest");
  assert(app.state().adding.input, "counterexample not offered");

  // Compiler errors land in Problems.
  await set("language", "c");
  await run("open", "0First");
  await until(() => /main\.c$/.test(vscode.window.activeTextEditor?.document.fileName), "main.c");
  const c = vscode.window.activeTextEditor.document;
  await replace(c, "int main(void) {\n return unknown;\n}\n");
  await run("test");
  const [problem] = vscode.languages.getDiagnostics(c.uri);
  assert.equal(problem.source, "verd");
  assert.equal(problem.range.start.line, 1);
  await run("doctor");
  assert.match(app.state().output.title, /^Verd/);
  await run("submit"); // the lesson has no judge
  assert.notEqual(app.state().output.title, "Submit");

  // Submit streams each status. The stand-in records what it was asked.
  const fake = path.join(dir, "fake verd");
  const log = path.join(dir, "asked");
  fs.writeFileSync(
    fake,
    `#!/bin/sh
echo "$@" >> "${log}"
case "$1" in
  submit) echo "your browser submits this one"; echo "Testing on test 3"; sleep 0.6; echo "$VERDICT"; [ "$VERDICT" = Accepted ];;
  *) echo '{"schema_version":1,"ok":true,"result":{"tests":[]}}';;
esac
`,
    { mode: 0o700 },
  );
  await set("path", fake);
  await set("confirmSubmit", "never");
  const round = path.join(dir, "verd", "1900", "A", "main.cpp");
  fs.mkdirSync(path.dirname(round), { recursive: true });
  fs.writeFileSync(round, "int main(){}\n");
  await vscode.window.showTextDocument(vscode.Uri.file(round));
  process.env.VERDICT = "Accepted";
  const going = run("submit");
  await until(() => /Testing on test 3$/.test(app.state().output?.text), "live status");
  await going;
  assert.match(app.state().output.text, /Accepted$/);
  assert(fs.readFileSync(log, "utf8").includes("submit " + round));
  const again = run("submit");
  await until(() => /Testing/.test(app.state().output?.text) && !/Accepted/.test(app.state().output.text), "second submit");
  await run("stop");
  await again;
  await until(() => /cannot withdraw/.test(app.state().output.text), "stopped");

  // A round: one clock, its problems in the panel, runs counted, a report.
  await set("path", process.env.VERD_BIN);
  await app.startRound(["1900A", "cses:1068", "--minutes", "30"]);
  assert.equal(app.state().id, "1900A");
  assert.match(app.body(), /Timed round.*data-end/s);
  assert.match(app.body(), /data-value="cses:1068"/);
  await run("roundPass");
  assert.equal(app.session().solved, 1);
  assert.match(app.body(), /passed 1\/2/);
  await app.endSession("round");
  assert.equal(app.session().active, false);
  assert(fs.readdirSync(path.join(dir, "verd", "rounds")).length === 1, "no report");
  await run("progress");
  assert.match(app.progress(), /Nothing to show yet/);

  // Somebody else's 2024/1/main.py is left alone.
  await set("path", process.env.VERD_BIN);
  const other = path.join(dir, "elsewhere", "2024", "1", "main.py");
  fs.mkdirSync(path.dirname(other), { recursive: true });
  fs.writeFileSync(other, "");
  await vscode.window.showTextDocument(vscode.Uri.file(other));
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(app.state().id, "1900A");
  console.log("Passed: Verd for VS Code");
};
