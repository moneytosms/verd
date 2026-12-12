const api = globalThis.browser || chrome;
const el = (id) => document.getElementById(id);
const statusText = (t) => {
  el("status").textContent = t;
};
async function ping() {
  try {
    const r = await api.runtime.sendMessage({ type: "ping" });
    statusText(r.error || "Connected · Verd " + r.version + " · " + r.handle);
  } catch {
    statusText("Verd is not running or not paired.");
  }
}
async function init() {
  const prefs = await api.storage.local.get([
    ...Verd.flags,
    "port",
    "minutes",
    "key",
  ]);
  el("port").value = prefs.port || 27184;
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
        await api.storage.local.set({ [flag]: box.checked });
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
    await api.storage.local.set({ key, port });
    el("key").value = "";
    await ping();
  };
  el("forget").onclick = async () => {
    await api.storage.local.remove("key");
    await api.storage.local.set({ open: false, fill: false });
    el("open").checked = el("fill").checked = false;
    statusText("Key removed. Rotate it in Verd to revoke access.");
  };
  if (prefs.key) await ping();
  else statusText("Not paired · Practice tools work on their own.");
}
init().catch(() => statusText("Could not load extension settings."));
