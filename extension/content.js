(() => {
  const api = globalThis.browser || chrome;
  const p = Verd.locate(location.href);
  const submit =
    location.origin === "https://codeforces.com" &&
    /^\/(?:(?:contest|gym)\/\d+|problemset)\/submit(?:\/[A-Z0-9]+)?\/?$/.test(
      location.pathname,
    );
  const task = Verd.csesTarget(location.href);
  const result = Verd.isCsesResult(location.href);
  if (!p && !submit && !task && !result) return;
  const send = (type, props = {}) =>
    api.runtime.sendMessage({ type, ...props });
  const root = document.documentElement;
  let epoch = 0,
    show = false,
    openButton,
    destination,
    selectedClient,
    defaultClient,
    message,
    fallback,
    focusButton,
    focusEnabled = false;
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
    if (p.source === "cses") return pre.textContent;
    // Mirror internal/scrape.preText: each tagged line can itself be
    // wrapped in presentation-only markup. Keep internal empty lines.
    const lines = pre.querySelectorAll(".test-example-line");
    let text;
    if (lines.length) {
      text = Array.from(lines, (line) => line.textContent).join("\n");
    } else {
      const c = pre.cloneNode(true);
      for (const br of c.querySelectorAll("br")) br.replaceWith("\n");
      text = c.textContent;
    }
    return text.replace(/\r/g, "").replace(/^\n+|\n+$/g, "") + "\n";
  }
  function focus(active) {
    root.classList.toggle("verd-focus", active);
    if (focusButton) {
      focusButton.textContent = active ? "Exit focus" : "Focus";
      focusButton.setAttribute("aria-pressed", String(active));
      focusButton.title = active
        ? "Exit focus (Esc)"
        : "Focus on statement and samples";
    }
  }
  async function copyCommand(nvim) {
    const command = (nvim ? ":VerdOpen " : "verd open ") + Verd.problemURL(p);
    try {
      await navigator.clipboard.writeText(command);
      message.textContent = nvim
        ? "Copied. Paste in Neovim with verd.nvim."
        : "Copied. Keep Verd running and paste in another terminal.";
    } catch {
      message.textContent = "Copy manually: " + command;
    }
  }
  async function launch(b) {
    // A page cannot trigger a copy by rewriting a select in the shared DOM.
    if (selectedClient === "nvim") return copyCommand(true);
    if (selectedClient === "vscode") {
      message.textContent = "Opening VS Code…";
      location.assign(Verd.vscodeURL(p));
      return;
    }
    b.disabled = true;
    message.textContent = "Connecting…";
    fallback.hidden = true;
    const id = epoch;
    try {
      const r = await send("open", { client: selectedClient });
      if (id !== epoch) return;
      message.textContent = r.error || "Sent to " + Verd.clients[r.client];
      fallback.hidden = !r.error;
    } catch {
      if (id !== epoch) return;
      message.textContent = "Reconnect the Verd companion.";
      fallback.hidden = false;
    } finally {
      b.disabled = false;
    }
  }
  document.addEventListener("keydown", (e) => {
    if (
      !e.isTrusted ||
      e.defaultPrevented ||
      e.isComposing ||
      e.target.closest?.(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="dialog"]',
      )
    )
      return;
    if (e.key === "Escape" && root.classList.contains("verd-focus")) {
      focus(false);
      return;
    }
    if (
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
  function submitForm() {
    const area = document.querySelector('textarea[name="source"]');
    const form = area?.form;
    const lang = form?.querySelector('select[name="programTypeId"]');
    const q = form?.querySelector(
      '[name="submittedProblemCode"],[name="submittedProblemIndex"]',
    );
    if (area && lang && q) return { area, form, lang, q };
  }
  // Put the Solution in the form, or say why not. Nothing is submitted here.
  async function fillForm({ area, form, lang, q }, type) {
    const selected = q.value.trim();
    const target = Verd.submitTarget(location.href, selected);
    if (!target) return { error: "Choose the problem first" };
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
    )
      return {
        error: "Use an empty, visible source box and matching problem",
      };
    const r = await send(type, { selected });
    if (r.error) return { error: r.error, unclaimed: true };
    if (
      r.contest !== target.contest ||
      r.index !== target.index ||
      q.value.trim() !== selected ||
      ![...lang.options].some((o) => o.value === String(r.compiler)) ||
      area.value.trim() ||
      !area.isConnected
    )
      return { error: "Check problem and language. Paste manually." };
    q.value = code;
    if (q.value !== code) return { error: "Select the matching problem" };
    q.dispatchEvent(new Event("change", { bubbles: true }));
    lang.value = String(r.compiler);
    lang.dispatchEvent(new Event("change", { bubbles: true }));
    if (
      !area.isConnected ||
      area.value.trim() ||
      q.value !== code ||
      lang.value !== String(r.compiler)
    )
      return { error: "Form changed. Paste manually." };
    area.value = r.source;
    area.dispatchEvent(new Event("input", { bubbles: true }));
    area.dispatchEvent(new Event("change", { bubbles: true }));
    const text = (s) => s.replace(/\r\n?/g, "\n");
    return {
      intact: () =>
        area.isConnected &&
        q.value === code &&
        lang.value === String(r.compiler) &&
        text(area.value) === text(r.source),
    };
  }
  function offerFill() {
    const parts = submitForm();
    if (!parts) return;
    button(container(parts.lang), "Fill from Verd", async (b) => {
      const { error } = await fillForm(parts, "fill");
      b.textContent = error || "Filled by Verd · review before submitting";
    });
  }
  function fillTask(form, r) {
    const file = form.querySelector('input[type="file"]');
    const lang = form.querySelector('select[name="lang"]');
    const name = Verd.csesLanguages[r.ext];
    const option =
      lang && [...lang.options].find((o) => o.value === name || o.text === name);
    if (!file || !option)
      return { error: "Choose the language and paste manually." };
    const files = new DataTransfer();
    files.items.add(new File([r.source], "main." + r.ext));
    file.files = files.files;
    file.dispatchEvent(new Event("change", { bubbles: true }));
    lang.value = option.value;
    lang.dispatchEvent(new Event("change", { bubbles: true }));
    return {
      intact: () =>
        file.isConnected &&
        file.files.length === 1 &&
        lang.value === option.value,
    };
  }
  // The judge may run its own check before it enables Submit. Wait for it, and
  // never enable the button or answer the check ourselves.
  function cleared(form) {
    const answers = form.querySelectorAll('[name="cf-turnstile-response"]');
    const boxes = form.querySelectorAll(".turnstile-container, .cf-turnstile");
    if (answers.length) return [...answers].every((a) => a.value);
    return ![...boxes].some((box) => box.childElementCount);
  }
  let autoStarted = false;
  async function autoSubmit() {
    if (autoStarted) return;
    const parts = submitForm();
    const form =
      parts?.form ||
      (task && document.querySelector('input[type="file"]')?.form);
    const press = form?.querySelector(
      'input[type="submit"], button[type="submit"]',
    );
    if (!press) return; // Not signed in, or a browser check is in the way.
    autoStarted = true;
    let filled;
    if (task) {
      const r = await send("auto");
      filled = r.error ? { error: r.error, unclaimed: true } : fillTask(form, r);
    } else filled = await fillForm(parts, "auto");
    if (filled.unclaimed) {
      // You opened this page yourself. Leave it alone.
      autoStarted = false;
      return;
    }
    const note = document.createElement("span");
    note.dataset.verdUi = "";
    note.setAttribute("role", "status");
    press.after(note);
    if (filled.error) {
      note.textContent = "Verd did not submit: " + filled.error;
      return;
    }
    const until = Date.now() + 90000;
    while (press.disabled || !cleared(form)) {
      note.textContent = "Verd is waiting for the site's check…";
      if (Date.now() > until) {
        note.textContent = "Filled by Verd. Press Submit to finish.";
        return;
      }
      await new Promise((done) => setTimeout(done, 250));
    }
    if (!filled.intact()) {
      note.textContent = "The form changed, so Verd did not submit it.";
      return;
    }
    note.textContent = "Submitted by Verd";
    // Only the result of a submit that Verd made is read, and only in this tab.
    if (task)
      sessionStorage.setItem(
        "verd-submitted",
        JSON.stringify({ contest: task.contest, at: Date.now() }),
      );
    press.click();
  }
  // CSES has no public feed of results, so its own page has to say.
  function readResult() {
    let sent;
    try {
      sent = JSON.parse(sessionStorage.getItem("verd-submitted"));
    } catch {}
    if (!sent || !(Date.now() - sent.at < 300000)) return;
    const since = Date.now();
    const look = setInterval(() => {
      const verdict = Verd.csesVerdict(
        [...document.querySelectorAll("tr")]
          .filter((row) => row.cells.length === 2)
          .map((row) => [...row.cells].map((c) => c.textContent)),
      );
      if (verdict) {
        clearInterval(look);
        sessionStorage.removeItem("verd-submitted");
        send("verdict", { contest: sent.contest, verdict }).catch(() => {});
      } else if (Date.now() - since > 20000) {
        clearInterval(look);
        location.reload();
      }
    }, 500);
  }
  if (result) return readResult();
  async function refresh() {
    const id = ++epoch;
    const prefs = await send("prefs");
    if (id !== epoch) return;
    for (const el of injected.splice(0)) el.remove();
    openButton = focusButton = undefined;
    if (!prefs.open) defaultClient = selectedClient = undefined;
    const canFocus =
      p?.source === "cf" &&
      prefs.focus &&
      !!document.querySelector(".problem-statement .header .title");
    if (canFocus !== focusEnabled) focus(canFocus);
    focusEnabled = canFocus;
    root.classList.toggle("verd-reader", !!p && !!prefs.reader);
    const hideTags = p?.source === "cf" && prefs.blind;
    root.classList.toggle("verd-blind", !!hideTags && !show);
    if (submit && prefs.fill) offerFill();
    if ((submit || task) && prefs.auto) autoSubmit().catch(() => {});
    if (!p) return;
    const title = document.querySelector(
      p.source === "cf"
        ? ".problem-statement .header .title"
        : ".title-block h1,.content h1",
    );
    if (
      title &&
      (prefs.open ||
        hideTags ||
        (p.source === "cf" && prefs.rating) ||
        canFocus)
    ) {
      const ui = container(title);
      if (prefs.open) {
        openButton = button(ui, "Solve in Verd", launch);
        openButton.title = "Solve in Verd (Alt+V)";
        openButton.setAttribute("aria-keyshortcuts", "Alt+V");
        destination = document.createElement("select");
        destination.setAttribute("aria-label", "Destination for this problem");
        for (const [key, label] of Object.entries({
          auto: "Auto",
          ...Verd.clients,
          nvim: "Neovim · copy",
          vscode: "VS Code",
        })) {
          destination.add(new Option(label, key));
        }
        // Keep an explicit per-page choice when practice tools redraw.
        // A new saved default, or disabling Open, clears that override.
        if (defaultClient !== prefs.destination) {
          defaultClient = prefs.destination;
          selectedClient = defaultClient;
        }
        destination.value = selectedClient;
        function updateLabel() {
          openButton.textContent =
            selectedClient === "nvim" ? "Copy :VerdOpen" : "Solve in Verd";
          openButton.title = openButton.textContent + " (Alt+V)";
        }
        updateLabel();
        destination.addEventListener("change", (event) => {
          if (event.isTrusted) selectedClient = destination.value;
          else destination.value = selectedClient;
          updateLabel();
          fallback.hidden = true;
          message.textContent = "";
        });
        message = document.createElement("span");
        message.setAttribute("role", "status");
        fallback = document.createElement("span");
        fallback.hidden = true;
        const url = Verd.problemURL(p);
        for (const [label, cmd] of [
          ["Copy terminal command", "verd open "],
          ["Copy :VerdOpen", ":VerdOpen "],
        ]) {
          const copy = button(fallback, label, () =>
            copyCommand(cmd.startsWith(":")),
          );
          copy.title = cmd + url;
        }
        ui.append(destination, message, fallback);
      }
      if (canFocus) {
        focusButton = button(ui, "Focus", async () =>
          focus(!root.classList.contains("verd-focus")),
        );
        focus(root.classList.contains("verd-focus"));
      }
      if (hideTags)
        button(ui, show ? "Hide tags" : "Show tags", async () => {
          show = !show;
          await refresh();
          root.querySelector("[data-verd-ui] button[data-verd-blind]")?.focus();
        }).dataset.verdBlind = "";
      // Focus collapses the native sidebar, including its tag panel. Render
      // only the revealed text, never a copy of site controls or markup.
      if (hideTags && show && canFocus) {
        const tags = Array.from(
          document.querySelectorAll("#sidebar .tag-box"),
          (node) => node.textContent.trim(),
        ).filter(Boolean);
        if (tags.length) {
          const revealed = document.createElement("span");
          revealed.dataset.verdTags = "";
          revealed.textContent = tags.join(" · ");
          ui.append(revealed);
        }
      }
      if (prefs.rating && p.source === "cf" && (!hideTags || show)) {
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
