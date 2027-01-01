// The side panel, as HTML. Everything from verd, a judge or your program is
// text: it goes through esc before it gets near markup.
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const button = (command, label, css = "", value = "") =>
  `<button class="${css}" data-command="${command}" data-value="${esc(value)}">${esc(label)}</button>`;
const block = (title, text) =>
  `<h4>${esc(title)}</h4><pre>${esc(text === "" ? "(empty)" : text)}</pre>`;

function testRow(test, run) {
  const r = run?.tests?.find((t) => t.name === test.name);
  const verdict = r?.verdict || "";
  const failed = verdict && verdict !== "AC";
  let body = block("Input", test.input) + block("Expected", test.expected);
  if (failed) body += block("Your output", r.actual);
  if (r?.detail) body += `<p>${esc(r.detail)}</p>`;
  if (r?.hint) body += `<p>${esc(r.hint)}</p>`;
  if (r?.stderr) body += block("Error output", r.stderr);
  if (test.custom) body += button("deleteTest", "Delete", "quiet", test.name);
  return `<details data-key="test ${esc(test.name)}"${failed ? " open" : ""}>
    <summary><span class="verdict ${esc(verdict)}">${esc(verdict || "·")}</span> ${esc(test.name)}
    <span class="dim">${r ? `${r.time_ms} ms · ${(r.memory_mb || 0).toFixed(1)} MB` : ""}</span></summary>${body}</details>`;
}

const modes = { virtual: "Virtual contest", practice: "Practice", live: "Live contest", round: "Timed round" };
// The contest or round that is running, above whatever is open.
function sessionCard(c, here) {
  if (!c?.active) return "";
  const problems = (c.problems || []).map(
    (p) =>
      `<button class="row${p.id === here ? " here" : ""}" data-command="openProblem" data-value="${esc(p.id)}"><span class="mark ${esc(p.status)}">${{ solved: "✓", attempted: "✗" }[p.status] || "·"}</span><b>${esc(p.label)}</b> ${esc(p.name)} <span class="dim">${esc(p.result)}</span></button>`,
  );
  const s = c.standing;
  return `<section class="session"><p><b>${esc(c.name)}</b><br><span class="dim">${esc(modes[c.mode])} · <span data-start="${Number(c.start)}" data-end="${Number(c.end) || 0}" data-now="${Number(c.now)}"></span><br>${esc(c.score)}${s?.found ? `<br>Rank ${esc(s.rank)} of ${esc(s.total)}` : ""}</span></p>
  ${problems.join("") || `<p class="dim">The problems appear here when Codeforces lists them.</p>`}${c.note ? `<p class="dim">Not refreshed: ${esc(c.note)}</p>` : ""}${button("contestEnd", c.mode === "round" ? "End round" : "End contest", "secondary")}</section>`;
}

function body(s) {
  return sessionCard(s.session, s.id) + problemBody(s);
}
function problemBody(s) {
  const tail = s.output
    ? `<section><h3>${esc(s.output.title)}</h3><pre class="output" role="log">${esc(s.output.text)}</pre>${(
        s.output.actions || []
      )
        .map(([command, label]) => button(command, label))
        .join("")}</section>`
    : "";
  const working = s.busy ? `<p class="dim" role="status">${esc(s.busy)}</p>` : "";
  if (!s.id)
    return `<p>Open a problem to see its tests here.</p>${button("pick", "Choose a problem")}${button("open", "Open by ID or URL", "secondary")}${s.session?.active ? "" : button("contest", "Take a contest", "secondary") + button("round", "Timed round", "secondary")}${button("learn", "Try the offline lesson", "secondary")}${working}${tail}`;
  const p = s.problem || {};
  const limits = p.time_limit_ms
    ? `${p.time_limit_ms / 1000} s · ${p.memory_limit_mb} MB`
    : "";
  const run = s.run;
  const local = s.id.startsWith("0");
  const adding = s.adding
    ? `<form data-key="${esc(s.adding.key)}"><h3>New test</h3><label>Input<textarea name="input" rows="5">${esc(s.adding.input)}</textarea></label>
      <label>Expected output<textarea name="expected" rows="4">${esc(s.adding.expected)}</textarea></label>
      <button type="submit">Save and run</button>${button("cancelAdd", "Cancel", "secondary")}</form>`
    : "";
  return `<h2>${esc(s.id)}${p.name ? " · " + esc(p.name) : ""}</h2><p class="dim">${esc(limits)}${p.interactive ? " · interactive: tests cannot run here" : ""}</p>
  <div class="actions">${button("test", "Run tests")}${local ? "" : button("submit", "Submit", "secondary")}${button("stress", "Stress test", "secondary")}</div>${working}
  ${run ? `<p role="status"><b class="verdict ${esc(run.verdict)}">${esc(run.verdict)}</b> ${run.passed} of ${run.total} passed${s.stale ? ' <span class="dim">(before your last edit)</span>' : ""}</p>` : ""}
  ${run?.compile_error ? block("Compiler", run.compile_error) : ""}
  ${s.tests.map((t) => testRow(t, run)).join("")}
  ${adding || button("addTest", "Add a test", "quiet")}
  ${tail}
  ${p.statement ? `<details data-key="statement" open><summary>Statement</summary><div class="statement">${esc(p.statement)}</div></details>` : ""}`;
}

const style = `
body{padding:0 12px 16px;color:var(--vscode-foreground);font:var(--vscode-font-size)/1.5 var(--vscode-font-family)}
h2{font-size:1.15em;margin:12px 0 0}h3{font-size:1em;margin:14px 0 4px}h4{font-size:.9em;margin:8px 0 2px;font-weight:600}
p{margin:4px 0}.dim{color:var(--vscode-descriptionForeground)}
button{border:0;border-radius:2px;padding:5px 11px;margin:4px 6px 4px 0;cursor:pointer;color:var(--vscode-button-foreground);background:var(--vscode-button-background);font:inherit}
button:hover{background:var(--vscode-button-hoverBackground)}
button.secondary{color:var(--vscode-button-secondaryForeground);background:var(--vscode-button-secondaryBackground)}
button.quiet{padding:2px 0;color:var(--vscode-textLink-foreground);background:none}
button:focus-visible,summary:focus-visible,textarea:focus{outline:1px solid var(--vscode-focusBorder);outline-offset:1px}
pre,textarea{font:var(--vscode-editor-font-size) var(--vscode-editor-font-family);background:var(--vscode-textCodeBlock-background)}
pre{margin:2px 0;padding:6px 8px;max-height:240px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}.output{max-height:420px}
textarea{display:block;width:100%;box-sizing:border-box;color:var(--vscode-input-foreground);background:var(--vscode-input-background);border:1px solid var(--vscode-input-border,transparent)}
details{border-top:1px solid var(--vscode-panel-border,#8884);padding:4px 0}summary{cursor:pointer}
.statement{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:6px}
.verdict{color:var(--vscode-errorForeground)}.verdict.AC{color:var(--vscode-testing-iconPassed,#3a3)}.verdict:not(b):not(.AC){min-width:1em}
.session{border-bottom:1px solid var(--vscode-panel-border,#8884);margin-bottom:8px;padding-bottom:6px}
.mark{display:inline-block;width:1.4em;color:var(--vscode-descriptionForeground)}.mark.solved{color:var(--vscode-testing-iconPassed)}.mark.attempted{color:var(--vscode-errorForeground)}
button.row{display:block;width:100%;margin:0;padding:3px 6px;text-align:left;color:var(--vscode-foreground);background:none}button.row:hover{background:var(--vscode-list-hoverBackground)}button.row.here{background:var(--vscode-list-inactiveSelectionBackground)}`;

const script = `
const vscode = acquireVsCodeApi(), root = document.getElementById("root");
let skew = 0;
function tick() {
  const c = root.querySelector("[data-start]");
  if (!c) return;
  const now = Date.now() / 1000 + skew, start = +c.dataset.start, end = +c.dataset.end;
  const t = Math.max(0, Math.round(now < start ? start - now : end ? end - now : now - start)), two = n => String(n).padStart(2, "0");
  c.textContent = end && now >= end ? "time is up" : (now < start ? "starts in " : "") + Math.floor(t / 3600) + ":" + two(Math.floor(t / 60) % 60) + ":" + two(t % 60) + (now < start ? "" : end ? " left" : " so far");
}
setInterval(tick, 1000);
addEventListener("message", ({data}) => {
  const open = new Map([...root.querySelectorAll("details")].map(d => [d.dataset.key, d.open]));
  const old = root.querySelector("form"), typed = old && {key: old.dataset.key, input: old.input.value, expected: old.expected.value};
  const focus = document.activeElement?.name, page = scrollY;
  root.innerHTML = data.body;
  skew = data.skew || 0;
  tick();
  for (const d of root.querySelectorAll("details")) if (data.keep && open.has(d.dataset.key)) d.open = open.get(d.dataset.key);
  const form = root.querySelector("form");
  if (form && typed?.key === form.dataset.key) { form.input.value = typed.input; form.expected.value = typed.expected; if (focus) form[focus]?.focus(); }
  else form?.input.focus();
  if (data.keep) scrollTo(0, page);
  const log = root.querySelector("[role=log]");
  if (log) log.scrollTop = log.scrollHeight;
});
root.addEventListener("click", e => {
  const b = e.target.closest("button[data-command]");
  if (b) vscode.postMessage({command: b.dataset.command, value: b.dataset.value});
});
root.addEventListener("submit", e => {
  e.preventDefault();
  vscode.postMessage({command: "saveTest", input: e.target.input.value, expected: e.target.expected.value});
});
vscode.postMessage({command: "ready"});`;

const page = (nonce) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'">
<style nonce="${nonce}">${style}</style></head><body><div id="root"></div><script nonce="${nonce}">${script}</script></body></html>`;

module.exports = { body, page, esc };
