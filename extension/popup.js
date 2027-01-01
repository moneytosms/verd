const api = globalThis.browser || chrome;
const el = (id) => document.getElementById(id);
const statusText = (t) => {
  el("status").textContent = t;
};
async function ping(client, candidate) {
  if (client === "nvim")
    return statusText(
      "Paste the copied :VerdOpen command in Neovim. No pairing needed.",
    );
  if (client === "vscode")
    return statusText(
      "Opens through the Verd extension for VS Code. No pairing needed.",
    );
  try {
    const r = await api.runtime.sendMessage({
      type: "ping",
      client,
      candidate,
    });
    statusText(
      r.error || "Connected · " + Verd.clients[r.client] + " · " + r.version,
    );
    return !!r.client;
  } catch {
    statusText("Start Verd and check the port.");
    return false;
  }
}
async function init() {
  const storage = api.storage.local;
  const prefs = await storage.get([
    ...Verd.flags,
    "minutes",
    "destination",
    "key",
    "port",
    "desktopKey",
    "desktopPort",
  ]);
  const select = el("client");
  el("destination").value = prefs.destination || "auto";
  el("destination").onchange = async () => {
    const destination = el("destination").value;
    await storage.set({ destination });
    if (Object.hasOwn(Verd.clients, destination)) {
      select.value = destination;
      select.onchange();
    }
    await ping(destination);
  };
  select.onchange = () => {
    const d = select.value === "desktop";
    el("port").value =
      (d ? prefs.desktopPort : prefs.port) ||
      prefs.port ||
      prefs.desktopPort ||
      27184;
    el("portHint").textContent = d
      ? "Use the configured base port. Desktop listens on the adjacent port."
      : "Use the configured base port.";
    el("key").value = "";
    el("forget").disabled = !(d ? prefs.desktopKey : prefs.key);
  };
  select.value =
    prefs.destination === "desktop" || (!prefs.key && prefs.desktopKey)
      ? "desktop"
      : "terminal";
  select.onchange();
  el("lead").hidden = !prefs.reminders;
  el("minutes").value = prefs.minutes || 15;
  for (const flag of Verd.flags) {
    const box = el(flag);
    box.checked = !!prefs[flag];
    box.onchange = async () => {
      try {
        if (
          flag === "reminders" &&
          box.checked &&
          !(await api.permissions.request({
            permissions: ["alarms", "notifications"],
          }))
        ) {
          box.checked = false;
          statusText("No reminder permission granted.");
          return;
        }
        await storage.set({ [flag]: box.checked });
        if (flag === "reminders") el("lead").hidden = !box.checked;
        if (
          box.checked &&
          !prefs.key &&
          !prefs.desktopKey &&
          (flag === "fill" ||
            flag === "auto" ||
            (flag === "open" &&
              !Verd.unpaired.includes(el("destination").value)))
        ) {
          el("connection").open = true;
          select.onchange();
          statusText("Pair a client first. Practice tools still work.");
        }
      } catch {
        box.checked = false;
        statusText("Cannot enable this option in this browser.");
      }
    };
  }
  el("minutes").onchange = async () => {
    if (el("minutes").checkValidity() && el("minutes").value)
      await api.storage.local.set({ minutes: +el("minutes").value });
  };
  el("pair").onclick = async () => {
    const key = el("key").value.trim(),
      port = +el("port").value;
    if (
      !/^[a-zA-Z0-9_-]{43}$/.test(key) ||
      !Number.isInteger(port) ||
      port < 1024 ||
      port > 65535
    )
      return statusText("Check the port and 43-character pairing key.");
    const client = select.value;
    const candidate =
      client === "desktop"
        ? { desktopKey: key, desktopPort: port }
        : { key, port };
    el("pair").disabled = select.disabled = true;
    try {
      if (!(await api.permissions.request(Verd.loopback))) {
        statusText("Allow local access to pair. Practice tools still work.");
        return;
      }
      if (!(await ping(client, candidate))) return;
      await storage.set(candidate);
      Object.assign(prefs, candidate);
      select.onchange();
      el("connection").open = false;
    } catch {
      statusText("Check your browser's local access permission.");
    } finally {
      el("pair").disabled = select.disabled = false;
    }
  };
  el("check").onclick = () => ping(select.value);
  el("forget").onclick = async () => {
    const desktop = select.value === "desktop";
    const keys = desktop ? ["desktopKey", "desktopPort"] : ["key", "port"];
    await storage.remove(keys);
    for (const k of keys) delete prefs[k];
    if (!prefs.key && !prefs.desktopKey) {
      await storage.set({ fill: false, auto: false });
      el("fill").checked = el("auto").checked = false;
      if (!Verd.unpaired.includes(el("destination").value)) {
        await storage.set({ open: false });
        el("open").checked = false;
      }
      await api.permissions.remove(Verd.loopback);
    }
    select.onchange();
    statusText("Key removed. Rotate it in Verd to revoke access.");
  };
  if (prefs.key || prefs.desktopKey || Verd.unpaired.includes(prefs.destination))
    await ping(prefs.destination);
  else statusText("Not paired · Practice tools work on their own.");
}
init().catch(() => statusText("Could not load extension settings."));
