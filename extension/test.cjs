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

const paired = {
  port: 27184,
  key: "a".repeat(43),
  desktopPort: 27184,
  desktopKey: "b".repeat(43),
};

test("manual commands rebuild a canonical URL without query, fragment or shell text", () => {
  for (const url of [
    cf + "/problemset/problem/1/A",
    cf + "/gym/101/problem/E2",
    cf + "/contest/123/problem/F",
    "https://cses.fi/problemset/task/1068/",
  ]) {
    assert.equal(
      Verd.problemURL(Verd.locate(url + "?locale=en&cmd=$stuff#frag")),
      url,
    );
  }
});

test("only configured ports are probed; keys and destinations are independent", () => {
  assert.deepEqual(Verd.endpoint(paired, "terminal"), {
    key: paired.key,
    host: "127.0.0.1:27184",
  });
  assert.deepEqual(Verd.endpoint(paired, "desktop"), {
    key: paired.desktopKey,
    host: "127.0.0.1:27185",
  });
  assert.equal(
    Verd.endpoint({ ...paired, desktopPort: 65535 }, "desktop").host,
    "127.0.0.1:65534",
  );
  for (const port of [-1, 0, 1023, 65536, "8080", 1234.5]) {
    assert.equal(Verd.endpoint({ ...paired, port }, "terminal"), undefined);
    assert.equal(
      Verd.endpoint({ ...paired, desktopPort: port }, "desktop"),
      undefined,
    );
  }
  assert.equal(
    Verd.endpoint({ key: paired.key, port: 27184 }, "desktop"),
    undefined,
  );
  assert.equal(Verd.endpoint(paired, "unknown"), undefined);
});

test("Auto prefers a running destination, remembers a tie, and ignores wrong identities", async () => {
  const online = async (client) => ({ client });
  assert.equal((await Verd.route(paired, "auto", online)).client, "desktop");
  assert.equal(
    (await Verd.route({ ...paired, lastClient: "terminal" }, "auto", online))
      .client,
    "terminal",
  );
  assert.equal(
    (
      await Verd.route(paired, "auto", async (client) => {
        if (client === "desktop") throw Error("not listening");
        return { version: "older terminal" };
      })
    ).client,
    "terminal",
  );
  assert.equal(
    (await Verd.route(paired, "auto", async () => ({ client: "terminal" })))
      .client,
    "terminal",
  );
  assert.match(
    (await Verd.route(paired, "desktop", async () => ({ client: "terminal" })))
      .error,
    /Wrong client/,
  );
});

test("pinned choice never falls through; page override does not change the default", async () => {
  const seen = [];
  const probe = async (client) => {
    seen.push(client);
    throw Error("offline");
  };
  const prefs = { ...paired, destination: "terminal" };
  assert.match((await Verd.route(prefs, null, probe)).error, /Run verd/);
  assert.deepEqual(seen, ["terminal"]);
  assert.match(
    (await Verd.route(prefs, "desktop", probe)).error,
    /Start Verd Desktop/,
  );
  assert.deepEqual(seen, ["terminal", "desktop"]);
  assert.equal(prefs.destination, "terminal");
  assert.match((await Verd.route({}, "auto", probe)).error, /Pair/);
  assert.deepEqual(seen, ["terminal", "desktop"]);
});

test("worker never leaks local keys, dispatches once on busy and ignores page-supplied URLs", async () => {
  const vm = require("node:vm");
  const listener = { addListener() {} };
  const prefs = { ...paired, open: true };
  const sent = [];
  const worker = {
    Verd,
    chrome: {
      runtime: {
        getURL: (page) => "chrome-extension://" + "a".repeat(32) + "/" + page,
        id: "trusted",
        onMessage: listener,
        onStartup: listener,
      },
      storage: {
        local: {
          get: async () => prefs,
          set: async (o) => Object.assign(prefs, o),
        },
        onChanged: listener,
      },
      permissions: { onAdded: listener },
    },
  };
  vm.runInNewContext(
    require("node:fs").readFileSync(require.resolve("./background.js"), "utf8"),
    worker,
  );
  worker.bridge = async (settings, client, path, p) => {
    sent.push({ client, path, p });
    if (path === "/ping") return { client, handle: "private" };
    return { error: "busy" };
  };
  const sender = {
    id: "trusted",
    frameId: 0,
    tab: {},
    url: cf + "/contest/1900/problem/A",
  };
  const publicPrefs = await worker.handle({ type: "prefs" }, sender);
  assert.equal(publicPrefs.key, undefined);
  assert.equal(publicPrefs.desktopKey, undefined);
  assert.equal(publicPrefs.open, true);
  for (const s of [
    { ...sender, id: "unknown" },
    { ...sender, frameId: 1 },
    { ...sender, url: "https://example.com/" },
  ])
    await worker.handle({ type: "open" }, s);
  assert.equal(sent.length, 0);
  const result = await worker.handle(
    { type: "open", url: "https://example.com/" },
    sender,
  );
  assert.match(result.error, /busy/);
  assert.equal(result.handle, undefined);
  assert.deepEqual(
    sent.filter((c) => c.path !== "/ping"),
    [{ client: "desktop", path: "/open", p: Verd.locate(sender.url) }],
  );
  assert.equal(prefs.lastClient, undefined);
});

test("reminders survive offline startup, notify once, and stay off when disabled", async () => {
  const vm = require("node:vm");
  const listener = { addListener() {}, hasListener: () => false };
  const prefs = {
    reminders: true,
    minutes: 15,
    rounds: [
      {
        id: 42,
        phase: "BEFORE",
        name: "Offline fixture",
        startTimeSeconds: Math.floor(Date.now() / 1000) + 300,
      },
    ],
  };
  const alarms = new Map();
  const shown = [];
  let calls = 0;
  const worker = {
    Verd,
    chrome: {
      runtime: {
        getURL: (page) => "chrome-extension://" + "a".repeat(32) + "/" + page,
        onMessage: listener,
        onStartup: listener,
      },
      storage: {
        local: {
          get: async () => structuredClone(prefs),
          set: async (o) => Object.assign(prefs, structuredClone(o)),
          remove: async (key) => delete prefs[key],
        },
        onChanged: listener,
      },
      permissions: { contains: async () => true, onAdded: listener },
      alarms: {
        onAlarm: listener,
        get: async (name) => alarms.get(name),
        create: async (name, options) => alarms.set(name, options),
        clear: async (name) => alarms.delete(name),
        clearAll: async () => alarms.clear(),
      },
      notifications: {
        onClicked: listener,
        create: async (id) => shown.push(id),
      },
    },
  };
  vm.runInNewContext(
    require("node:fs").readFileSync(require.resolve("./background.js"), "utf8"),
    worker,
  );
  worker.cf = async () => {
    calls++;
    throw Error("offline");
  };
  await worker.updateSchedule(true);
  assert(alarms.has("verd-next"));
  assert(alarms.has("verd-poll"));
  await worker.notify();
  await worker.notify();
  assert.deepEqual(shown, ["verd-42"]);
  assert(!alarms.has("verd-next"));
  prefs.reminders = false;
  await worker.updateSchedule(true);
  await worker.notify();
  assert.equal(calls, 1);
  assert.equal(alarms.size, 0);
  assert.equal(prefs.rounds, undefined);
});

test("a CSES result is read once it is final", () => {
  const read = Verd.csesVerdict;
  assert.equal(read([["Status:", "READY"], ["Result:", " ACCEPTED "]]), "ACCEPTED");
  assert.equal(read([["Status:", "READY"], ["Result:", "WRONG  ANSWER"]]), "WRONG ANSWER");
  assert.equal(read([["Status:", "COMPILE ERROR"]]), "COMPILE ERROR");
  assert.equal(read([["Status:", "TESTING 3/14"]]), undefined);
  assert.equal(read([["Result:", "<b>1"]]), undefined);
  assert(Verd.isCsesResult("https://cses.fi/problemset/result/123/"));
  for (const no of ["https://cses.fi/problemset/task/1", "https://cses.fi.evil/problemset/result/1/", "http://cses.fi/problemset/result/1/"])
    assert(!Verd.isCsesResult(no));
});

test("CSES submit pages and the VS Code link carry only the problem", () => {
  const cses = "https://cses.fi/problemset/submit/1068/";
  assert.deepEqual(Verd.csesTarget(cses), {
    source: "cses",
    contest: 1068,
    index: "cses",
  });
  for (const u of [
    "https://cses.fi/problemset/task/1068/",
    "https://cses.fi.example.com/problemset/submit/1068/",
    "http://cses.fi/problemset/submit/1068/",
    "https://user@cses.fi/problemset/submit/1068/",
  ])
    assert.equal(Verd.csesTarget(u), undefined);
  assert.deepEqual(Verd.submitTarget(cf + "/gym/100100/submit/E"), {
    source: "cf",
    contest: 100100,
    index: "E",
  });
  assert.equal(
    Verd.vscodeURL(Verd.locate(cf + "/contest/1900/problem/A?x=$y#z")),
    "vscode://moneytosms.verd/open?url=" +
      encodeURIComponent(cf + "/contest/1900/problem/A"),
  );
});
