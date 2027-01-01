// Auto-submit from `verd submit` to a submitted form, with the real CLI, the
// unpacked extension and local copies of the two judges' forms. Offline: no
// account, no contest request, and nothing leaves this computer.
//   VERD_BIN=/absolute/path/to/verd node extension/autosubmit.cjs
const assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const { createHmac } = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright-core");

const bin = process.env.VERD_BIN;
assert(bin && path.isAbsolute(bin), "Set VERD_BIN to an absolute path");
const source = '#include <cstdio>\nint main() { puts("<&>"); }\n';

// The parts of the Codeforces page that matter: an Ace editor mirrored into a
// hidden textarea, and a button that its own script disables.
const codeforces = ({ languages = [54, 89], check = "", text = "" } = {}) => `
<form class="submit-form" method="post" action="/posted" enctype="multipart/form-data">
  <select name="submittedProblemIndex"><option value="">Choose</option><option value="A">A</option><option value="B">B</option></select>
  <select name="programTypeId">${languages.map((id) => `<option value="${id}">${id}</option>`).join("")}</select>
  <textarea hidden id="sourceCodeTextarea" name="source">${text}</textarea><div id="editor" style="height:50px">editor</div>
  ${check}<input class="submit" type="submit" value="Submit" disabled>
</form><script>
  const q = document.querySelector("[name=submittedProblemIndex]");
  q.addEventListener("change", () => document.querySelector(".submit").disabled = !q.value);
</script>`;
const cses = `<form method="post" action="/posted" enctype="multipart/form-data">
  <input type="file" name="file"><select name="lang"><option>Assembly</option><option>C++</option></select>
  <input type="submit" value="Submit"></form>`;
// Testing at first, then the result, the way the page fills in.
const csesResult = `<table><tr><td>Task:</td><td>Weird Algorithm</td></tr>
  <tr><td>Status:</td><td id="s">TESTING</td></tr><tr><td>Result:</td><td id="r"></td></tr></table>
  <table><tr><td>#1</td><td>ACCEPTED</td><td>0.00 s</td></tr></table>
  <script>setTimeout(() => { s.textContent = "READY"; r.textContent = "ACCEPTED"; }, 900)</script>`;

// A stand-in for Verd's bridge, for the Codeforces cases: there the CLI first
// asks Codeforces for your latest submission, which this test must not do.
const key = "k".repeat(43);
let offer;
const asked = [];
const fake = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const q = JSON.parse(body);
    asked.push(q);
    const hit =
      offer &&
      offer.contest === q.contest &&
      offer.index === q.index &&
      (!q.auto || offer.auto);
    if (!hit) return res.writeHead(204).end();
    const text = JSON.stringify(offer);
    offer = undefined;
    const mac = createHmac("sha256", key)
      .update(["verd-reply", req.headers["x-verd-nonce"], 200, text].join("\n"))
      .digest("hex");
    res.writeHead(200, { "X-Verd-Reply": mac }).end(text);
  });
});

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verd-auto-"));
  // The popup asks for loopback access; a headless browser cannot answer it.
  const unpacked = path.join(tmp, "extension");
  fs.cpSync(__dirname, unpacked, { recursive: true });
  const manifest = JSON.parse(
    fs.readFileSync(path.join(unpacked, "manifest.json")),
  );
  manifest.host_permissions.push(...manifest.optional_host_permissions);
  delete manifest.optional_host_permissions;
  fs.writeFileSync(
    path.join(unpacked, "manifest.json"),
    JSON.stringify(manifest),
  );
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    args: [
      "--disable-extensions-except=" + unpacked,
      "--load-extension=" + unpacked,
    ],
  });
  let child;
  try {
    context.setDefaultTimeout(8000);
    const worker =
      context.serviceWorkers()[0] ||
      (await context.waitForEvent("serviceworker"));
    const set = (o) => worker.evaluate((v) => chrome.storage.local.set(v), o);
    await new Promise((r) => fake.listen(0, "127.0.0.1", r));
    let html = codeforces();
    const posts = [];
    await context.route(/^https:/, (route) => {
      const r = route.request();
      if (r.method() === "POST")
        posts.push((r.postDataBuffer() || "").toString());
      route.fulfill({
        contentType: "text/html",
        body: r.url().includes("/problemset/result/")
          ? csesResult
          : r.url().includes("cses.fi")
          ? cses
          : r.method() === "POST"
            ? "ok"
            : html,
      });
    });
    const page = await context.newPage();
    const form = "https://codeforces.com/contest/1900/submit/A";
    const give = (o) =>
      (offer = {
        contest: 1900,
        index: "A",
        compiler: 89,
        source,
        auto: true,
        ...o,
      });
    const settle = () => page.waitForTimeout(500);
    const waitAsk = async (n) => {
      for (let i = 0; i < 80 && asked.length < n; i++)
        await page.waitForTimeout(50);
      assert(asked.length >= n, "the page never asked Verd");
      await settle();
    };

    // Off by default, even when paired.
    await set({ key, port: fake.address().port });
    give();
    await page.goto(form);
    await settle();
    assert.equal(asked.length, 0);

    await set({ auto: true });
    await page.waitForURL("**/posted");
    assert.equal(posts.length, 1);
    assert.match(posts[0], /name="programTypeId"\r\n\r\n89/);
    assert.match(posts[0], /name="submittedProblemIndex"\r\n\r\nA/);
    assert(posts[0].includes('puts("<&>")'));

    // Opening the page yourself, or a handoff you did not mark automatic.
    let seen = asked.length;
    await page.goto(form);
    await waitAsk(seen + 1);
    give({ auto: false });
    seen = asked.length;
    await page.goto(form);
    await waitAsk(seen + 1);
    assert.equal(posts.length, 1);
    assert.equal(await page.locator("#sourceCodeTextarea").inputValue(), "");

    // An unknown compiler, and code already in the box, are left to you.
    html = codeforces({ languages: [54] });
    give();
    await page.goto(form);
    await page.getByText("Verd did not submit").waitFor();
    html = codeforces({ text: "mine" });
    give();
    await page.goto(form);
    await page.getByText("Verd did not submit").waitFor();
    assert.equal(
      await page.locator("#sourceCodeTextarea").inputValue(),
      "mine",
    );
    offer = undefined;
    assert.equal(posts.length, 1);

    // The site's own check has to pass first. Verd waits and does not answer it.
    html = codeforces({
      check:
        '<div class="cf-turnstile"><input type="hidden" name="cf-turnstile-response"></div>',
    });
    give();
    await page.goto(form);
    await page.getByText("waiting for the site's check").waitFor();
    await settle();
    assert.equal(posts.length, 1);
    await page.evaluate(() => {
      document.querySelector("[name=cf-turnstile-response]").value = "passed";
    });
    await page.waitForURL("**/posted");
    assert.equal(posts.length, 2);

    // The real CLI, headless: pair it, submit from it.
    const dir = path.join(tmp, "home");
    fs.mkdirSync(dir);
    const env = { PATH: process.env.PATH };
    for (const k of [
      "HOME",
      "XDG_CONFIG_HOME",
      "XDG_DATA_HOME",
      "XDG_CACHE_HOME",
      "XDG_RUNTIME_DIR",
    ])
      env[k] = dir;
    const verd = (...args) => execFileSync(bin, args, { env, encoding: "utf8" });
    verd("init", "--no-setup");
    const port = fake.address().port === 27184 ? 27194 : 27184;
    verd("config", "set", "extension_port", String(port));
    verd("config", "set", "source_cses", "true");
    // Its browser is a file: this test opens the page it asks for.
    const opened = path.join(dir, "opened");
    const browser = path.join(dir, "browser.sh");
    fs.writeFileSync(browser, '#!/bin/sh\nprintf %s "$1" > "' + opened + '"\n');
    fs.chmodSync(browser, 0o700);
    verd("config", "set", "browser", browser);
    function start(...args) {
      const c = spawn(bin, args, { env });
      c.text = "";
      c.stdout.on("data", (d) => (c.text += d));
      c.stderr.on("data", (d) => (c.text += d));
      c.done = new Promise((r) => c.on("close", r));
      c.until = async (test) => {
        for (let i = 0; i < 160 && !test(c.text); i++)
          await page.waitForTimeout(50);
        assert(test(c.text), c.text);
      };
      return (child = c);
    }
    const pair = start("pair", "--auto");
    await pair.until((s) => /Waiting for the browser/.test(s));
    const popup = await context.newPage();
    await popup.goto(new URL("popup.html", worker.url()).href);
    await popup.locator("#connection summary").click();
    await popup.locator("#port").fill(String(port));
    await popup
      .locator("#key")
      .fill(pair.text.match(/key +([A-Za-z0-9_-]{43})/)[1]);
    await popup.locator("#pair").click();
    await popup.locator("#status:has-text('Connected')").waitFor();
    assert.equal(await pair.done, 0, pair.text);
    assert.match(pair.text, /Auto submit is on/);

    const file = path.join(dir, "verd", "cses", "1068", "main.cpp");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, source);
    const sent = posts.length;
    const submit = start("submit", file);
    await submit.until(
      () => fs.existsSync(opened) && fs.readFileSync(opened, "utf8"),
    );
    const url = fs.readFileSync(opened, "utf8");
    assert.equal(url, "https://cses.fi/problemset/submit/1068/");
    await page.goto(url);
    await page.waitForURL("**/posted");
    assert.equal(posts.length, sent + 1);
    assert.match(posts.at(-1), /filename="main\.cpp"/);
    assert.match(posts.at(-1), /name="lang"\r\n\r\nC\+\+/);
    assert(posts.at(-1).includes('puts("<&>")'));
    await submit.until((s) => /is submitting it/.test(s));
    await page.goto("https://cses.fi/problemset/result/77/");
    assert.equal(await submit.done, 0, submit.text);
    assert.match(submit.text, /Accepted/);
    assert.match(verd("api", "problem", "cses:1068"), /"status":"solved"/);
    console.log(
      "Passed: auto-submit on both judges' forms, opt-in, site check, refusals, and the real CLI without a TUI",
    );
  } finally {
    child?.kill();
    fake.close();
    await context.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
