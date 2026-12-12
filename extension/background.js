if (typeof importScripts === "function") importScripts("shared.js");
const api = globalThis.browser || chrome;
const storage = api.storage.local;
// Only the background worker and popup need the signing key.
storage.setAccessLevel?.({ accessLevel: "TRUSTED_CONTEXTS" }).catch(() => {});
const extensionOrigin = api.runtime.getURL("").replace(/\/$/, "");
const alertPermissions = { permissions: ["alarms", "notifications"] };
async function bridge(path, target) {
  const { key, port } = await storage.get(["key", "port"]);
  if (!key || !Number.isInteger(port) || port < 1024 || port > 65535)
    return { error: "Pair your browser in Verd Settings." };
  const host = "127.0.0.1:" + port,
    body = JSON.stringify(target || {});
  const headers = await Verd.sign(key, extensionOrigin, host, path, body);
  const r = await fetch("http://" + host + path, {
    method: "POST",
    body,
    headers,
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(4500),
  });
  if (r.status === 403) return { error: "Pair again in Verd Settings." };
  if (r.status === 204)
    return { error: "No matching handoff. Paste your clipboard instead." };
  if (!r.ok && r.status !== 409) throw Error("bridge");
  const text = await r.text();
  if (
    !(await Verd.verifyReply(
      key,
      headers["X-Verd-Nonce"],
      r.status,
      text,
      r.headers.get("X-Verd-Reply"),
    ))
  )
    throw Error("Untrusted reply");
  return JSON.parse(text);
}
async function cf(method) {
  const r = await fetch("https://codeforces.com/api/" + method, {
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Error("API");
  const data = await r.json();
  if (data.status !== "OK") throw Error("API");
  return data.result;
}
let loading;
async function ratings() {
  const { ratings: cached } = await storage.get("ratings");
  if (cached && Date.now() - cached.at < 86400000) return cached.map;
  if (!loading)
    loading = (async () => {
      const map = {};
      for (const p of (await cf("problemset.problems")).problems) {
        if (Number.isInteger(p.rating) && p.rating > 0)
          map[p.contestId + ":" + p.index] = p.rating;
      }
      await storage.set({ ratings: { map, at: Date.now() } });
      return map;
    })().finally(() => {
      loading = null;
    });
  return loading;
}
async function handle(m, sender) {
  if (sender.id !== api.runtime.id) return {};
  const prefs = await storage.get(Verd.flags);
  if (m.type === "prefs") return prefs;
  if (sender.url === api.runtime.getURL("popup.html") && m.type === "ping")
    return bridge("/ping");
  if (!sender.tab || sender.frameId !== 0 || !sender.url) return {};
  const p = Verd.locate(sender.url);
  if (m.type === "ping" && p && prefs.open) return bridge("/ping");
  if (m.type === "open" && p && prefs.open) return bridge("/open", p);
  if (m.type === "rating" && p?.source === "cf" && prefs.rating)
    return { rating: (await ratings())[p.contest + ":" + p.index] };
  if (m.type === "fill" && prefs.fill) {
    const target = Verd.submitTarget(sender.url, m.selected);
    if (target) return bridge("/pending-submit", target);
  }
  return { error: "No matching action enabled." };
}
api.runtime.onMessage.addListener((m, sender, send) => {
  handle(m, sender).then(send, () =>
    send({ error: "Verd is unavailable. Check the app and extension port." }),
  );
  return true;
});
let scheduling = Promise.resolve();
const pollName = "verd-poll";
async function updateSchedule(refresh) {
  if (!(await api.permissions.contains(alertPermissions))) return;
  const {
    reminders,
    minutes = 15,
    notified = {},
    rounds = [],
  } = await storage.get(["reminders", "minutes", "notified", "rounds"]);
  if (!reminders) {
    await api.alarms.clearAll();
    await storage.remove("rounds");
    return;
  }
  if (!(await api.alarms.get(pollName)))
    await api.alarms.create(pollName, {
      periodInMinutes: 360,
      delayInMinutes: 360,
    });
  const data = refresh
    ? (await cf("contest.list")).filter((c) => c.phase === "BEFORE")
    : rounds;
  if (!(await storage.get("reminders")).reminders) return;
  await storage.set({ rounds: data });
  const upcoming = Verd.notices(data, minutes, notified, Date.now()).sort(
    (a, b) => a.when - b.when,
  );
  await api.alarms.clear("verd-next");
  if (upcoming.length)
    await api.alarms.create("verd-next", { when: upcoming[0].when });
}
function schedule(refresh) {
  scheduling = scheduling.then(() => updateSchedule(refresh)).catch(() => {});
}
async function notify() {
  const {
    reminders,
    minutes = 15,
    rounds = [],
    notified = {},
  } = await storage.get(["reminders", "minutes", "rounds", "notified"]);
  if (!reminders || !(await api.permissions.contains(alertPermissions))) return;
  const now = Date.now();
  for (const c of Verd.notices(rounds, minutes, notified, now)) {
    if (
      c.start - now > minutes * 60000 ||
      !(await storage.get("reminders")).reminders
    )
      continue;
    await api.notifications.create("verd-" + c.id, {
      type: "basic",
      title: c.name,
      message:
        "Starts in " +
        Math.ceil((c.start - now) / 60000) +
        " min · Open on Codeforces",
      iconUrl: api.runtime.getURL("icon.png"),
    });
    notified[c.id] = now;
  }
  const fresh = Object.fromEntries(
    Object.entries(notified).filter(([, at]) => now - at < 30 * 86400000),
  );
  await storage.set({ notified: fresh });
  await updateSchedule(false);
}
function bind() {
  if (!api.alarms || !api.notifications) return;
  if (!api.alarms.onAlarm.hasListener(onAlarm))
    api.alarms.onAlarm.addListener(onAlarm);
  if (!api.notifications.onClicked.hasListener(onClick))
    api.notifications.onClicked.addListener(onClick);
}
function onClick(id) {
  if (/^verd-\d+$/.test(id))
    api.tabs.create({ url: "https://codeforces.com/contest/" + id.slice(5) });
}
function onAlarm(a) {
  if (a.name === pollName) schedule(true);
  if (a.name === "verd-next")
    scheduling = scheduling.then(notify).catch(() => {});
}
bind();
api.permissions.onAdded.addListener(bind);
api.runtime.onStartup.addListener(() => schedule(true));
api.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.reminders || changes.minutes) {
    bind();
    schedule(!!changes.reminders?.newValue);
  }
  if (Verd.flags.some((k) => changes[k]) || changes.key || changes.port)
    api.tabs
      .query({ url: ["https://codeforces.com/*", "https://cses.fi/*"] })
      .then((tabs) => {
        for (const t of tabs)
          api.tabs.sendMessage(t.id, { type: "refresh" }).catch(() => {});
      });
});
