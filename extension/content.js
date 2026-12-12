(() => {
  const api = globalThis.browser || chrome;
  const p = Verd.locate(location.href);
  const submit =
    location.origin === "https://codeforces.com" &&
    /^\/(?:contest\/\d+|problemset)\/submit(?:\/[A-Z0-9]+)?\/?$/.test(
      location.pathname,
    );
  if (!p && !submit) return;
  const send = (type, props = {}) =>
    api.runtime.sendMessage({ type, ...props });
  const root = document.documentElement;
  let epoch = 0,
    show = false,
    openButton;
  const injected = [];
  function container(parent) {
    const span = document.createElement("span");
    span.dataset.verdUi = "";
    parent.after(span);
    injected.push(span);
    return span;
  }
  function button(parent, title, fn) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = title;
    b.addEventListener("click", (ev) => {
      if (!ev.isTrusted) return;
      ev.preventDefault();
      fn(b).catch(() => {
        b.textContent = "Unavailable";
      });
    });
    parent.append(b);
    return b;
  }
  function sampleText(pre) {
    const c = pre.cloneNode(true);
    for (const br of c.querySelectorAll("br")) br.replaceWith("\n");
    const lines = [...c.children].filter((x) => x.tagName === "DIV");
    const t = lines.length
      ? lines.map((el) => el.textContent).join("\n")
      : c.textContent;
    return p.source === "cses"
      ? pre.textContent
      : t.replace(/\r/g, "").replace(/^\n+|\n+$/g, "") + "\n";
  }
  async function launch(b) {
    b.disabled = true;
    try {
      const r = await send("open");
      b.textContent = r.error || "Opened in Verd";
    } finally {
      b.disabled = false;
    }
  }
  document.addEventListener("keydown", (e) => {
    if (
      e.isTrusted &&
      e.altKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.shiftKey &&
      !e.repeat &&
      e.code === "KeyV" &&
      openButton &&
      !openButton.disabled
    ) {
      e.preventDefault();
      launch(openButton).catch(() => {});
    }
  });
  function offerFill() {
    const area = document.querySelector('textarea[name="source"]');
    const form = area?.form;
    const lang = form?.querySelector('select[name="programTypeId"]');
    const q = form?.querySelector(
      '[name="submittedProblemCode"],[name="submittedProblemIndex"]',
    );
    if (!area || !lang || !q) return;
    const tools = container(lang);
    button(tools, "Fill from Verd", async (b) => {
      const selected = q.value.trim();
      const target = Verd.submitTarget(location.href, selected);
      if (!target) {
        b.textContent = "Choose the problem first";
        return;
      }
      const code =
        q.name === "submittedProblemCode"
          ? target.contest + target.index
          : target.index;
      const ace = form.querySelector("#editor");
      if (
        (selected && selected !== code) ||
        area.value.trim() ||
        area.disabled ||
        area.readOnly ||
        (!area.getClientRects().length && !ace?.getClientRects().length)
      ) {
        b.textContent = "Use an empty, visible source box and matching problem";
        return;
      }
      const r = await send("fill", { selected });
      if (r.error) {
        b.textContent = r.error;
        return;
      }
      if (
        r.contest !== target.contest ||
        r.index !== target.index ||
        q.value.trim() !== selected ||
        ![...lang.options].some((o) => o.value === String(r.compiler)) ||
        area.value.trim() ||
        !area.isConnected
      ) {
        b.textContent = "Check problem and language. Paste manually.";
        return;
      }
      q.value = code;
      if (q.value !== code) {
        b.textContent = "Select the matching problem";
        return;
      }
      q.dispatchEvent(new Event("change", { bubbles: true }));
      lang.value = String(r.compiler);
      lang.dispatchEvent(new Event("change", { bubbles: true }));
      if (
        !area.isConnected ||
        area.value.trim() ||
        q.value !== code ||
        lang.value !== String(r.compiler)
      ) {
        b.textContent = "Form changed. Paste manually.";
        return;
      }
      area.value = r.source;
      area.dispatchEvent(new Event("input", { bubbles: true }));
      area.dispatchEvent(new Event("change", { bubbles: true }));
      b.textContent = "Filled by Verd · review before submitting";
    });
  }
  async function refresh() {
    const id = ++epoch;
    const prefs = await send("prefs");
    if (id !== epoch) return;
    for (const el of injected.splice(0)) el.remove();
    openButton = undefined;
    root.classList.toggle("verd-reader", !!p && !!prefs.reader);
    root.classList.toggle("verd-blind", !!p && !!prefs.blind && !show);
    if (submit && prefs.fill) offerFill();
    if (!p) return;
    const title = document.querySelector(
      ".problem-statement .header .title,.title-block h1,.content h1,h1",
    );
    if (title && (prefs.open || prefs.blind || prefs.rating)) {
      const ui = container(title);
      if (prefs.open) {
        const b = (openButton = button(ui, "Open in Verd", launch));
        b.disabled = true;
        send("ping")
          .then((r) => {
            b.disabled = !!r.error;
            b.title = r.error || "Alt+V";
          })
          .catch(() => {
            b.title = "Open Verd and reconnect in the popup.";
          });
      }
      if (prefs.blind)
        button(ui, show ? "Hide tags" : "Show tags", async () => {
          show = !show;
          await refresh();
        });
      if (prefs.rating && p.source === "cf" && (!prefs.blind || show)) {
        send("rating")
          .then(({ rating }) => {
            if (!rating || id !== epoch) return;
            const badge = document.createElement("span");
            badge.dataset.verdRating = "";
            badge.textContent = String(rating);
            badge.style.color =
              rating >= 2400
                ? "#c31c30"
                : rating >= 2100
                  ? "#a55701"
                  : rating >= 1900
                    ? "#9716ac"
                    : rating >= 1600
                      ? "#1434b5"
                      : rating >= 1400
                        ? "#046f75"
                        : rating >= 1200
                          ? "#12743a"
                          : "#555";
            ui.append(badge);
          })
          .catch(() => {});
      }
    }
    if (prefs.copy) {
      const samples =
        p.source === "cf"
          ? document.querySelectorAll(
              ".sample-test .input pre,.sample-test .output pre",
            )
          : [];
      if (p.source === "cses") {
        for (const h of document.querySelectorAll(
          '.content h1[id^="example"]',
        )) {
          for (let el = h.nextElementSibling; el; el = el.nextElementSibling) {
            if (el.matches("pre")) samples.push(el);
            else if (
              !el.matches("p") ||
              !["Input:", "Output:"].includes(el.textContent.trim())
            )
              break;
          }
        }
      }
      for (const pre of samples)
        button(container(pre), "Copy sample", async (b) => {
          await navigator.clipboard.writeText(sampleText(pre));
          b.textContent = "Copied";
          setTimeout(() => (b.textContent = "Copy sample"), 1200);
        });
    }
  }
  api.runtime.onMessage.addListener((m) => {
    if (m.type === "refresh") refresh().catch(() => {});
  });
  refresh().catch(() => {});
})();
