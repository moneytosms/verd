// Offline checks. Run from the checkout with Node 20+; no packages required.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
require("./shared.js");
const cf = "https://codeforces.com";
test("only exact, supported HTTPS problem URLs", () => {
  assert.deepEqual(Verd.locate(cf + "/problemset/problem/1/A"), {
    source: "cf",
    contest: 1,
    index: "A",
  });
  assert.equal(Verd.locate(cf + "/contest/1900/problem/A").route, "contest");
  assert.equal(Verd.locate(cf + "/gym/100100/problem/E2").route, "gym");
  assert.equal(
    Verd.locate("https://cses.fi/problemset/task/1068/").index,
    "cses",
  );
  for (const u of [
    "http://codeforces.com/contest/1900/problem/A",
    cf + ".example.com/contest/1900/problem/A",
    cf + "/contest/10/standings",
    cf + "/contest/10/submit/A",
    "https://cses.fi/problemset/submit/1068/",
  ])
    assert.equal(Verd.locate(u), undefined);
});
test("submit form needs a specific matching target", () => {
  assert.deepEqual(Verd.submitTarget(cf + "/contest/1900/submit/A"), {
    source: "cf",
    contest: 1900,
    index: "A",
  });
  assert.deepEqual(Verd.submitTarget(cf + "/problemset/submit", "1919D2"), {
    source: "cf",
    contest: 1919,
    index: "D2",
  });
  assert.equal(Verd.submitTarget(cf + "/problemset/submit", ""), undefined);
  assert.equal(Verd.submitTarget(cf + "/contest/1900/submit"), undefined);
  assert.equal(
    Verd.submitTarget(cf + ".example.com/contest/1/submit/A"),
    undefined,
  );
});
test("worker signs the same bytes the Go server verifies", async () => {
  const parts = [
    "chrome-extension://" + "a".repeat(32),
    "127.0.0.1:27184",
    "/open",
    '{"source":"cf","contest":1,"index":"A"}',
    123456,
    "0".repeat(32),
  ];
  const key = "test-key";
  const h = await Verd.sign(key, ...parts);
  const [origin, host, path, body, now, nonce] = parts;
  const sig = createHmac("sha256", key)
    .update(["POST", host, path, origin, now, nonce, body].join("\n"))
    .digest("hex");
  assert.equal(h["X-Verd-Signature"], sig);
  assert(!JSON.stringify(h).includes(key));
});
test("contests already notified or started do not appear again", () => {
  const c = [1, 2, 3, 4].map((id) => ({
    id,
    phase: id === 3 ? "FINISHED" : "BEFORE",
    startTimeSeconds: id === 4 ? 1000 : 4000,
    name: "Round " + id,
  }));
  assert.deepEqual(Verd.notices(c, 15, { 2: 1 }, 1500000), [
    { id: 1, name: "Round 1", start: 4000000, when: 3100000 },
  ]);
});
test("an unpaired local process cannot spoof an editor fill", async () => {
  const key = "k",
    nonce = "abc",
    body = '{"source":"sample"}';
  const sig = createHmac("sha256", key)
    .update(["verd-reply", nonce, 200, body].join("\n"))
    .digest("hex");
  assert(await Verd.verifyReply(key, nonce, 200, body, sig));
  assert(!(await Verd.verifyReply(key, nonce, 200, "different", sig)));
  assert(!(await Verd.verifyReply(key, nonce, 200, body, null)));
});
