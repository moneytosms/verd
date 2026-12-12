// No build step. This file also runs in Firefox's background document.
globalThis.Verd = (() => {
  const flags = [
    "open",
    "fill",
    "rating",
    "blind",
    "copy",
    "reader",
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
  function submitTarget(href, selected = "") {
    const u = new URL(href);
    if (u.origin !== "https://codeforces.com" || u.username || u.password)
      return;
    const contest = u.pathname.match(
      /^\/contest\/([1-9]\d{0,8})\/submit(?:\/([A-Z][A-Z0-9]{0,7}))?\/?$/,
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
  return { flags, locate, submitTarget, sign, verifyReply, notices };
})();
