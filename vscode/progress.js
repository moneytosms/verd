// Your progress as one page of plain SVG in the editor's own colours. It has no
// script: a mark's details are its <title>, and the tables hold the numbers.
const { esc } = require("./panel");

const W = 640,
  H = 200,
  LEFT = 44,
  BOTTOM = 24;
const day = (at) => new Date(at * 1000).toLocaleDateString();
const percent = (x) => Math.round((x || 0) * 100) + "%";
const text = (x, y, s, anchor = "start", css = "") =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" class="${css}">${esc(s)}</text>`;
const frame = (label, inner) =>
  `<svg viewBox="0 0 ${W} ${H + BOTTOM}" role="img" aria-label="${esc(label)}">${inner}</svg>`;

function ratingChart(history) {
  const values = history.map((h) => h.rating);
  const low = Math.floor(Math.min(...values) / 100) * 100,
    high = Math.max(low + 200, Math.ceil(Math.max(...values) / 100) * 100);
  const first = history[0].at,
    span = Math.max(1, history.at(-1).at - first);
  const x = (h) => LEFT + ((h.at - first) / span) * (W - LEFT - 56),
    y = (v) => 10 + (1 - (v - low) / (high - low)) * (H - 20);
  const step = Math.ceil((high - low) / 400) * 100;
  let grid = "";
  for (let v = low; v <= high; v += step)
    grid += `<line x1="${LEFT}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="grid"/>${text(LEFT - 8, y(v) + 4, v, "end")}`;
  const end = history.at(-1);
  return frame(
    `Codeforces rating over ${history.length} contests, now ${end.rating}`,
    grid +
      `<polyline class="line" points="${history.map((h) => x(h).toFixed(1) + "," + y(h.rating).toFixed(1)).join(" ")}"/>` +
      history
        .map(
          (h) =>
            `<g class="point"><circle r="9" cx="${x(h)}" cy="${y(h.rating)}" class="hit"/><circle r="4" cx="${x(h)}" cy="${y(h.rating)}" class="dot"/><title>Contest ${esc(h.contest)}, ${esc(day(h.at))}: ${h.rating} (${h.delta > 0 ? "+" : ""}${h.delta})</title></g>`,
        )
        .join("") +
      text(x(end) + 10, y(end.rating) + 4, end.rating, "start", "strong") +
      text(LEFT, H + 16, day(first)) +
      (history.length > 1 ? text(x(end), H + 16, day(end.at), "end") : ""),
  );
}

function solvedChart(buckets) {
  const top = Math.max(...buckets.map((b) => b.count));
  const slot = (W - LEFT) / buckets.length,
    wide = Math.min(44, slot - 2);
  return frame(
    "Problems solved at each rating",
    `<line x1="${LEFT}" x2="${W}" y1="${H}" y2="${H}" class="grid"/>` +
      buckets
        .map((b, i) => {
          const tall = Math.max(2, (b.count / top) * (H - 24)),
            at = LEFT + i * slot + (slot - wide) / 2,
            r = Math.min(4, tall);
          const every = Math.ceil(buckets.length / 12);
          return (
            `<g class="point"><path class="bar" d="M${at} ${H}v${-(tall - r)}q0 ${-r} ${r} ${-r}h${wide - 2 * r}q${r} 0 ${r} ${r}v${tall - r}z"/><title>${b.rating}: ${b.count} solved</title></g>` +
            (b.count === top || i === buckets.length - 1
              ? text(at + wide / 2, H - tall - 6, b.count, "middle", "strong")
              : "") +
            (i % every ? "" : text(at + wide / 2, H + 16, b.rating, "middle"))
          );
        })
        .join(""),
  );
}
const table = (head, rows) =>
  `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;

const verdicts = {
  OK: "Accepted",
  WRONG_ANSWER: "Wrong answer",
  TIME_LIMIT_EXCEEDED: "Time limit",
  MEMORY_LIMIT_EXCEEDED: "Memory limit",
  RUNTIME_ERROR: "Runtime error",
  COMPILATION_ERROR: "Compile error",
};

function body(s) {
  if (!s.submissions && !s.solved)
    return `<h1>Your progress</h1><p>Nothing to show yet. Set your Codeforces handle with <code>verd setup</code>, then run <b>Verd: Fetch Your Submissions</b>.</p>`;
  const tile = (value, label) =>
    `<div><strong>${esc(value)}</strong><span>${esc(label)}</span></div>`;
  const counts = Object.entries(s.verdicts || {}).sort((a, b) => b[1] - a[1]);
  return `<h1>${esc(s.handle || "Your progress")}</h1>
  <div class="tiles">${tile(s.rating || "unrated", s.rating ? `${s.rank}, best ${s.max_rating}` : "rating")}${tile(s.solved, "solved")}${tile(percent(s.ac_rate), `of ${s.submissions} submissions accepted`)}${tile(s.streak, `day streak, best ${s.max_streak}`)}</div>
  ${s.history?.length ? `<h2>Rating</h2>${ratingChart(s.history)}` : ""}
  ${s.by_rating?.length ? `<h2>Solved by rating</h2>${solvedChart(s.by_rating)}` : ""}
  ${s.tags?.length ? `<h2>Topics</h2><p>Coverage is how much of a topic near your rating, ${esc(s.band?.join(" to "))}, you have solved.${s.weaknesses?.length ? ` Weakest: ${esc(s.weaknesses.join(", "))}.` : ""}</p>${table(["Topic", "Solved", "Coverage", "First try"], s.tags.map((t) => [t.tag, t.solved, percent(t.coverage), percent(t.first_try)]))}` : ""}
  ${counts.length ? `<h2>Results</h2>${table(["Result", "Submissions"], counts.map(([v, n]) => [verdicts[v] || v.toLowerCase().replaceAll("_", " "), n]))}` : ""}
  ${s.unsolved?.length ? `<h2>Tried, not solved</h2>${table(["Problem", "Attempts", "Last"], s.unsolved.map((u) => [`${u.id} ${u.name}`, u.attempts, day(u.last)]))}` : ""}
  <p>${s.synced_at ? `Synced ${esc(new Date(s.synced_at * 1000).toLocaleString())}.` : ""}</p>`;
}

const style = `
body{max-width:720px;margin:0 auto;padding:8px 24px 40px;color:var(--vscode-foreground);font:var(--vscode-font-size)/1.5 var(--vscode-font-family)}
h1{font-size:1.5em;margin:12px 0}h2{font-size:1.1em;margin:28px 0 8px}p{color:var(--vscode-descriptionForeground)}
.tiles{display:flex;flex-wrap:wrap;gap:12px 32px}.tiles div{display:grid}.tiles strong{font-size:1.6em;line-height:1.2}.tiles span{color:var(--vscode-descriptionForeground)}
svg{display:block;width:100%;height:auto}text{fill:var(--vscode-descriptionForeground);font-size:12px}text.strong{fill:var(--vscode-foreground);font-weight:600}
.grid{stroke:var(--vscode-widget-border,#8884);stroke-width:1}.line{fill:none;stroke:var(--vscode-charts-blue);stroke-width:2;stroke-linejoin:round}
.dot{fill:var(--vscode-charts-blue);stroke:var(--vscode-editor-background);stroke-width:2}.hit{fill:transparent}.bar{fill:var(--vscode-charts-blue)}
.point:hover .dot,.point:hover .bar{fill:var(--vscode-foreground)}
table{border-collapse:collapse;width:100%}th,td{text-align:right;padding:4px 8px;border-bottom:1px solid var(--vscode-widget-border,#8884);font-variant-numeric:tabular-nums}
th:first-child,td:first-child{text-align:left;padding-left:0}th{font-weight:600}`;

module.exports = {
  body,
  page: (s, nonce) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'">
<title>Verd progress</title><style nonce="${nonce}">${style}</style></head><body>${body(s)}</body></html>`,
};
