// Auto-submit in a real Firefox: pairing, both judges' forms and the CSES
// result. Offline: the browser's proxy is a local copy of the two sites.
//   FIREFOX=/abs/firefox GECKODRIVER=/abs/geckodriver node extension/firefox.cjs
const assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const { createHmac } = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");

const { FIREFOX, GECKODRIVER } = process.env;
assert(FIREFOX && GECKODRIVER, "Set FIREFOX and GECKODRIVER to absolute paths");
const key = "k".repeat(43);
const source = '#include <cstdio>\nint main() { puts("<&>"); }\n';
const codeforces = `<form class="submit-form" method="post" action="/posted" enctype="multipart/form-data">
  <select name="submittedProblemIndex"><option value="">Choose</option><option value="A">A</option></select>
  <select name="programTypeId"><option value="54">a</option><option value="89">b</option></select>
  <textarea hidden id="sourceCodeTextarea" name="source"></textarea><div id="editor" style="height:50px">editor</div>
  <input class="submit" type="submit" value="Submit" disabled></form><script>
  const q = document.querySelector("[name=submittedProblemIndex]");
  q.addEventListener("change", () => document.querySelector(".submit").disabled = !q.value);</script>`;
const cses = `<form method="post" action="/problemset/send" enctype="multipart/form-data">
  <input type="file" name="file"><select name="lang"><option>C++</option></select><input type="submit" value="Submit"></form>`;
const result = `<table><tr><td>Status:</td><td id="s">PENDING</td></tr><tr><td>Result:</td><td id="r"></td></tr></table>
  <script>setTimeout(() => { s.textContent = "READY"; r.textContent = "ACCEPTED"; }, 700)</script>`;
const listen = (s) => new Promise((r) => s.listen(0, "127.0.0.1", () => r(s.address().port)));
const read = async (req) => {
  const all = [];
  for await (const c of req) all.push(c);
  return Buffer.concat(all).toString();
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(test, what) {
  for (let i = 0; i < 150; i++) {
    if (await test()) return;
    await pause(100);
  }
  assert.fail("Timed out: " + what);
}

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verd-firefox-"));
  const closing = [];
  let driver, session;
  try {
    // The judges: HTTPS with a throwaway certificate, reached through CONNECT.
    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=verd-test",
      "-addext", "subjectAltName=DNS:codeforces.com,DNS:cses.fi", "-keyout", path.join(tmp, "k.pem"), "-out", path.join(tmp, "c.pem")], { stdio: "ignore" });
    const posts = [];
    const judge = https.createServer(
      { key: fs.readFileSync(path.join(tmp, "k.pem")), cert: fs.readFileSync(path.join(tmp, "c.pem")) },
      async (req, res) => {
        if (req.method === "POST") posts.push(await read(req));
        if (req.url === "/problemset/send") return res.writeHead(302, { Location: "/problemset/result/77/" }).end();
        res.writeHead(200, { "Content-Type": "text/html" }).end(
          "<!doctype html>" + (req.url.includes("/result/") ? result : req.headers.host === "cses.fi" ? cses : req.method === "POST" ? "ok" : codeforces));
      });
    const judgePort = await listen(judge);
    const proxy = http.createServer((_, res) => res.writeHead(502).end());
    proxy.on("connect", (req, socket) => {
      socket.on("error", () => {});
      if (!/^(codeforces\.com|cses\.fi):443$/.test(req.url)) return socket.end("HTTP/1.1 502 No\r\n\r\n");
      const on = net.connect(judgePort, "127.0.0.1", () => {
        socket.write("HTTP/1.1 200 OK\r\n\r\n");
        on.pipe(socket).pipe(on);
      });
      on.on("error", () => socket.destroy());
    });
    const proxyPort = await listen(proxy);

    // Verd's side of the bridge, checking what Firefox really signs and sends.
    let offer, status;
    const told = [], origins = new Set();
    const bridge = http.createServer(async (req, res) => {
      const body = await read(req), h = req.headers;
      if (req.url === "/status") return (status = body), res.end();
      const q = JSON.parse(body);
      const sign = (...parts) => createHmac("sha256", key).update(parts.join("\n")).digest("hex");
      origins.add(h.origin);
      assert.equal(h["x-verd-signature"], sign("POST", h.host, req.url, h.origin, h["x-verd-time"], h["x-verd-nonce"], body));
      const reply = (o) => {
        const text = JSON.stringify(o);
        res.writeHead(200, { "X-Verd-Reply": sign("verd-reply", h["x-verd-nonce"], 200, text) }).end(text);
      };
      if (req.url === "/ping") return reply({ version: "test", client: "terminal" });
      if (req.url === "/verdict") return told.push(q.verdict), reply({ ok: true });
      if (!offer || offer.contest !== q.contest || offer.index !== q.index) return res.writeHead(204).end();
      reply(offer);
      offer = undefined;
    });
    const bridgePort = await listen(bridge);
    closing.push(judge, proxy, bridge);

    // Firefox asks for loopback access with a prompt WebDriver cannot answer.
    const unpacked = path.join(tmp, "extension");
    fs.cpSync(__dirname, unpacked, { recursive: true });
    const file = path.join(unpacked, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(file));
    manifest.host_permissions.push(...manifest.optional_host_permissions);
    delete manifest.optional_host_permissions;
    delete manifest.background.service_worker; // as pack.py does for Firefox
    // WebDriver may not touch an extension's page, so a script in the test's copy of the popup
    // does the pairing by hand: it fills the fields, presses the buttons and reports the status.
    manifest.background.scripts.push("open-popup.js");
    fs.writeFileSync(path.join(unpacked, "open-popup.js"), 'browser.tabs.create({ url: "popup.html" });');
    fs.writeFileSync(path.join(unpacked, "drive.js"), `(async () => {
      const at = (id) => document.getElementById(id), pause = () => new Promise((r) => setTimeout(r, 50));
      while (!at("auto").onchange || !at("pair").onclick) await pause();
      // Firefox grants this only to a real click, so the prompt itself is not covered here.
      browser.permissions.request = async () => true;
      at("port").value = ${bridgePort};
      at("key").value = "${key}";
      at("pair").click();
      for (let i = 0; i < 100 && !/^Connected/.test(at("status").textContent); i++) await pause();
      at("auto").click();
      while (!(await browser.storage.local.get("auto")).auto) await pause();
      fetch("http://127.0.0.1:${bridgePort}/status", { method: "POST", body: at("status").textContent });
    })();`);
    const popup = path.join(unpacked, "popup.html");
    fs.writeFileSync(popup, fs.readFileSync(popup, "utf8").replace("</body>", '<script src="drive.js"></script></body>'));
    fs.writeFileSync(file, JSON.stringify(manifest));

    const port = await new Promise((r) => {
      const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); });
    });
    driver = spawn(GECKODRIVER, ["--port", String(port), "--binary", FIREFOX], { stdio: "ignore" });
    const wd = async (method, url, body) => {
      const r = await fetch(`http://127.0.0.1:${port}${url}`, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
      const { value } = await r.json();
      if (!r.ok) throw Error(`${url}: ${value.message}`);
      return value;
    };
    await until(() => wd("GET", "/status").then(() => true, () => false), "geckodriver");
    const uuid = "8f0c5a0e-6f2a-4b61-9f37-5d0f2c1b7a10", id = manifest.browser_specific_settings.gecko.id;
    const made = await wd("POST", "/session", { capabilities: { alwaysMatch: {
      acceptInsecureCerts: true,
      proxy: { proxyType: "manual", sslProxy: "127.0.0.1:" + proxyPort, httpProxy: "127.0.0.1:" + proxyPort },
      "moz:firefoxOptions": { args: ["-headless"], prefs: { "extensions.webextensions.uuids": JSON.stringify({ [id]: uuid }) } },
    } } });
    session = "/session/" + made.sessionId;
    const go = (url) => wd("POST", session + "/url", { url });
    await wd("POST", session + "/moz/addon/install", { path: unpacked, temporary: true });

    await until(() => status, "pairing");
    assert.match(status, /^Connected · Terminal/);

    offer = { contest: 1900, index: "A", compiler: 89, source, auto: true };
    await go("https://codeforces.com/contest/1900/submit/A");
    await until(() => posts.length === 1, "the Codeforces submit");
    assert.match(posts[0], /name="programTypeId"\r\n\r\n89/);
    assert(posts[0].includes('puts("<&>")'));

    offer = { contest: 1068, index: "cses", ext: "cpp", source, auto: true };
    await go("https://cses.fi/problemset/submit/1068/");
    await until(() => posts.length === 2, "the CSES submit");
    assert.match(posts[1], /filename="main\.cpp"/);
    await until(() => told.length, "the CSES result");
    assert.deepEqual(told, ["ACCEPTED"]);

    // A page you open yourself is left alone.
    await go("https://cses.fi/problemset/submit/1069/");
    await pause(700);
    assert.equal(posts.length, 2);
    assert.deepEqual([...origins], ["moz-extension://" + uuid]);
    console.log("Passed: pairing, auto-submit and the CSES result in Firefox " + made.capabilities.browserVersion);
  } finally {
    if (session) await fetch(`http://127.0.0.1:${driver.spawnargs[2]}${session}`, { method: "DELETE" }).catch(() => {});
    driver?.kill();
    for (const s of closing) s.closeAllConnections?.(), s.close();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
