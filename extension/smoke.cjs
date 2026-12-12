// Optional browser-level fixture. No cookies, contest requests, keys or native apps.
// Chromium uses the unpacked extension; Firefox can run the same checks manually
// using the checklist in README.md (Playwright has no temporary add-on API).
const assert = require("node:assert/strict");
const cses = `<!doctype html><html><body>
  <div class="title-block"><h1>Fixture</h1></div>
  <div class="content"><div class="md">
    <h1 id="example1">Example 1</h1><p>Input:</p><pre>5\n</pre><p>Output:</p><pre>4 2 5 3 1\n</pre>
    <h1 id="example2">Example 2</h1><p>Input:</p><pre>3\n</pre><p>Output:</p><pre>NO SOLUTION\n</pre>
    <h1 id="notes">Notes</h1><pre>not a sample</pre>
  </div></div></body></html>`;
const { chromium } = require("playwright-core");

const fixture = `<!doctype html><html lang="en"><body>
  <div id="header">Navigation</div>
  <div id="sidebar"><div class="sidebox"><span class="countdown">00:25:40</span></div></div>
  <div id="pageContent"><div class="problem-statement">
    <div class="header"><div class="title">A. Fixture</div></div>
    <p>A statement</p><div class="tag-box">greedy</div>
    <div class="sample-test"><div class="input"><pre><div><div class="test-example-line">first</div><div class="test-example-line"></div><div class="test-example-line">last</div></div></pre></div></div>
    <div class="sample-test"><div class="input"><pre>1<br>2</pre></div></div>
  </div></div>
  <input aria-label="Notes"><div id="footer">Footer</div>
</body></html>`;

async function smoke() {
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    args: [
      "--disable-extensions-except=" + __dirname,
      "--load-extension=" + __dirname,
    ],
  });
  try {
    context.setDefaultTimeout(8000);
    const worker =
      context.serviceWorkers()[0] ||
      (await context.waitForEvent("serviceworker"));
    const popup = await context.newPage();
    await popup.goto(new URL("popup.html", worker.url()).href);
    await popup.locator("#status:has-text('Not paired')").waitFor();
    for (const id of ["focus", "copy", "reader", "blind", "open"])
      await popup.locator("#" + id).check();
    await popup.locator("#status:has-text('Pair a client')").waitFor();
    const page = await context.newPage();
    await page.route("**/*", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: route.request().url().startsWith("https://cses.fi/")
          ? cses
          : fixture,
      }),
    );
    await page.goto("https://codeforces.com/contest/1900/problem/A");
    await page.getByRole("button", { name: "Exit focus" }).waitFor();
    assert(await page.locator("#header").isHidden());
    assert(await page.locator(".countdown").isVisible());
    const copy = page.getByRole("button", { name: "Copy sample" });
    const dest = page.getByLabel("Destination for this problem");
    // A scripted change event must not override the user's destination.
    await dest.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal(await dest.inputValue(), "terminal");
    assert(await page.locator(".tag-box").isHidden());
    await page.getByRole("button", { name: "Show tags" }).click();
    await page.getByRole("button", { name: "Hide tags" }).waitFor();
    assert(await page.locator(".tag-box").isVisible());
    assert.equal(await dest.inputValue(), "terminal");
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: "https://codeforces.com",
    });
    const readClipboard = () =>
      page.evaluate(() => navigator.clipboard.readText());
    await copy.first().click();
    await page.getByRole("button", { name: "Copied", exact: true }).waitFor();
    assert.equal(await readClipboard(), "first\n\nlast\n");
    await popup.locator("#reader").uncheck();
    await page.locator("html:not(.verd-reader)").waitFor();
    assert.equal(await dest.inputValue(), "terminal");
    await popup.locator("#reader").check();
    await page.locator("html.verd-reader").waitFor();
    await page.keyboard.press("Escape");
    assert(await page.locator("#header").isVisible());
    await page.getByRole("textbox").focus();
    await page.keyboard.press("Alt+v");
    assert(await page.getByRole("status").isHidden());
    await page.getByRole("textbox").blur();
    await page.keyboard.press("Alt+v");
    await page.getByRole("button", { name: "Copy terminal command" }).waitFor();
    assert.match(await page.getByRole("status").innerText(), /Pair Terminal/);
    await page.goto("https://cses.fi/problemset/task/1070/");
    await page.locator("html.verd-reader").waitFor();
    assert.equal(await dest.inputValue(), "auto");
    assert.equal(await copy.count(), 4);
    assert.equal(await page.locator("[data-verd-blind]").count(), 0);
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: "https://cses.fi",
    });
    await copy.last().click();
    await page.getByRole("button", { name: "Copied", exact: true }).waitFor();
    assert.equal(await readClipboard(), "NO SOLUTION\n");
    await page.goto("https://codeforces.com/blog/entry/123");
    assert.equal(
      await page.locator("html.verd-reader, [data-verd-ui]").count(),
      0,
    );
    await page.goto("https://codeforces.com/contest/1900/standings");
    await page.waitForLoadState("networkidle");
    assert.equal(await page.locator("[data-verd-ui]").count(), 0);
    await require("./captured.cjs")(context);
    console.log(
      "Passed: unpacked companion, focus, timer, input guard, fallback, page choice, sample text, reader, non-problem pages",
    );
  } finally {
    await context.close();
  }
}
smoke().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
