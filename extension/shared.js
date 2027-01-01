// No build step. This file also runs in Firefox's background document.
globalThis.Verd = (() => {
  const flags = [
    "open",
    "fill",
    "auto",
    "rating",
    "blind",
    "copy",
    "reader",
    "focus",
    "reminders",
  ];
  function locate(href) {
    const u = new URL(href);
    if (u.username || u.password) return;
    const path = u.pathname;
    let m;
    if (
      u.origin === "https://cses.fi" &&
      (m = path.match(/^\/problemset\/task\/([1-9]\d{0,8})\/?$/))
    )
      return { source: "cses", contest: +m[1], index: "cses" };
    if (u.origin !== "https://codeforces.com") return;
    if (
      (m = path.match(
        /^\/problemset\/problem\/([1-9]\d{0,8})\/([A-Z][A-Z0-9]{0,7})\/?$/,
      ))
    )
      return { source: "cf", contest: +m[1], index: m[2] };
    if (
      (m = path.match(
        /^\/(contest|gym)\/([1-9]\d{0,8})\/problem\/([A-Z][A-Z0-9]{0,7})\/?$/,
      ))
    )
      return { source: "cf", contest: +m[2], index: m[3], route: m[1] };
  }
  // CSES names its languages and takes a file, so the extension decides.
  const csesLanguages = {
    c: "C",
    cc: "C++",
    cpp: "C++",
    hs: "Haskell",
    java: "Java",
    js: "Node.js",
    pas: "Pascal",
    py: "Python3",
    rb: "Ruby",
    rs: "Rust",
    scala: "Scala",
  };
  function csesTarget(href) {
    const u = new URL(href);
    const m = u.pathname.match(/^\/problemset\/submit\/([1-9]\d{0,8})\/?$/);
    if (u.origin === "https://cses.fi" && !u.username && !u.password && m)
      return { source: "cses", contest: +m[1], index: "cses" };
  }
  const isCsesResult = (href) =>
    /^https:\/\/cses\.fi\/problemset\/result\/[1-9]\d{0,11}\/?$/.test(
      href.split(/[?#]/)[0],
    );
  // The result page is a table of labels and values. While the tests run there
  // is a status and no result.
  function csesVerdict(rows) {
    const value = (label) =>
      rows
        .find(([name]) => name.trim().replace(/:$/, "").toLowerCase() === label)
        ?.at(1)
        .trim()
        .replace(/\s+/g, " ")
        .toUpperCase();
    const status = value("status") || "";
    const word = value("result") || (/ERROR/.test(status) ? status : "");
    if (/^[A-Z][A-Z ]{0,39}$/.test(word)) return word;
  }
  function submitTarget(href, selected = "") {
    const u = new URL(href);
    if (u.origin !== "https://codeforces.com" || u.username || u.password)
      return;
    const contest = u.pathname.match(
      /^\/(?:contest|gym)\/([1-9]\d{0,8})\/submit(?:\/([A-Z][A-Z0-9]{0,7}))?\/?$/,
    );
    if (contest) {
      const idx = contest[2] || selected;
      if (/^[A-Z][A-Z0-9]{0,7}$/.test(idx))
        return { source: "cf", contest: +contest[1], index: idx };
    }
    if (/^\/problemset\/submit\/?$/.test(u.pathname)) {
      const m = selected.match(/^([1-9]\d{0,8})([A-Z][A-Z0-9]{0,7})$/);
      if (m) return { source: "cf", contest: +m[1], index: m[2] };
    }
  }
  function hex(bytes) {
    return Array.from(new Uint8Array(bytes), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  }
  async function sign(
    key,
    origin,
    host,
    path,
    body,
    now = Date.now(),
    nonce = hex(crypto.getRandomValues(new Uint8Array(16))),
  ) {
    const utf8 = new TextEncoder();
    const secret = await crypto.subtle.importKey(
      "raw",
      utf8.encode(key),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const payload = ["POST", host, path, origin, String(now), nonce, body].join(
      "\n",
    );
    return {
      "X-Verd-Time": String(now),
      "X-Verd-Nonce": nonce,
      "X-Verd-Signature": hex(
        await crypto.subtle.sign("HMAC", secret, utf8.encode(payload)),
      ),
    };
  }
  async function verifyReply(key, nonce, status, text, signature) {
    if (!/^[0-9a-f]{64}$/.test(signature)) return false;
    const utf8 = new TextEncoder();
    const secret = await crypto.subtle.importKey(
      "raw",
      utf8.encode(key),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const bytes = Uint8Array.from(signature.match(/../g), (x) =>
      parseInt(x, 16),
    );
    return crypto.subtle.verify(
      "HMAC",
      secret,
      bytes,
      utf8.encode(["verd-reply", nonce, status, text].join("\n")),
    );
  }
  function notices(contests, minutes, sent, now) {
    return contests
      .filter(
        (c) =>
          c.phase === "BEFORE" &&
          Number.isSafeInteger(c.id) &&
          c.id > 0 &&
          c.startTimeSeconds * 1000 > now &&
          !sent[c.id],
      )
      .map((c) => ({
        id: c.id,
        name: c.name,
        start: c.startTimeSeconds * 1000,
        when: Math.max(now + 1000, c.startTimeSeconds * 1000 - minutes * 60000),
      }));
  }
  const clients = { desktop: "Desktop", terminal: "Terminal" };
  // These destinations need no pairing: one copies a command, one is a link.
  const unpaired = ["nvim", "vscode"];
  const loopback = { origins: ["http://127.0.0.1/*"] };
  function endpoint(prefs, client) {
    const key = client === "desktop" ? prefs.desktopKey : prefs.key;
    const base = client === "desktop" ? prefs.desktopPort : prefs.port;
    if (
      !Object.hasOwn(clients, client) ||
      !/^[a-zA-Z0-9_-]{43}$/.test(key) ||
      !Number.isInteger(base) ||
      base < 1024 ||
      base > 65535
    )
      return;
    // Mirrors internal/bridge.DesktopPort; never discover or scan ports.
    const port = client === "desktop" ? base + (base === 65535 ? -1 : 1) : base;
    return { key, host: "127.0.0.1:" + port };
  }
  // Explicit choices never silently switch. Probe first, dispatch exactly once.
  async function route(prefs, requested, probe) {
    const choice = requested || prefs.destination || "auto";
    const candidates =
      choice === "auto"
        ? prefs.lastClient === "terminal"
          ? ["terminal", "desktop"]
          : ["desktop", "terminal"]
        : [choice];
    const paired = candidates.filter((c) => endpoint(prefs, c));
    if (!paired.length) {
      return {
        error:
          "Pair " + (clients[choice] || "a client") + " in the Verd popup.",
      };
    }
    const results = await Promise.all(
      paired.map(async (client) => {
        try {
          const r = await probe(client);
          if (!r.error && (r.client || "terminal") === client)
            return { ...r, client };
          return { error: r.error || "Wrong client. Check the base port." };
        } catch {
          return {
            error:
              client === "desktop"
                ? "Start Verd Desktop and retry."
                : "Run verd in a terminal and retry.",
          };
        }
      }),
    );
    return (
      results.find((r) => r.client) ||
      (paired.length === 1
        ? results[0]
        : {
            error:
              "No paired client available. Start Verd or reconnect in the popup.",
          })
    );
  }
  function problemURL(p) {
    if (p.source === "cses")
      return "https://cses.fi/problemset/task/" + p.contest + "/";
    return (
      "https://codeforces.com/" +
      (p.route
        ? p.route + "/" + p.contest + "/problem/"
        : "problemset/problem/" + p.contest + "/") +
      p.index
    );
  }
  return {
    flags,
    locate,
    submitTarget,
    csesTarget,
    csesVerdict,
    isCsesResult,
    csesLanguages,
    sign,
    verifyReply,
    notices,
    clients,
    unpaired,
    vscodeURL: (p) =>
      "vscode://moneytosms.verd/open?url=" + encodeURIComponent(problemURL(p)),
    loopback,
    endpoint,
    route,
    problemURL,
  };
})();
