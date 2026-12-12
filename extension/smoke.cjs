// Optional browser-level fixture. No cookies, contest requests, keys or native apps.
// Chromium uses the unpacked extension; Firefox can run the same checks manually
// using the checklist in README.md (Playwright has no temporary add-on API).
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const fixture = `<!doctype html><html lang="en"><body>
  <div id="header">Navigation</div>
  <div id="sidebar"><div class="sidebox"><span class="countdown">00:25:40</span></div></div>
  <div id="pageContent"><div class="problem-statement">
    <div class="header"><div class="title">A. Fixture</div></div>
    <p>A statement</p>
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
    for (const id of ["focus", "copy", "open"])
      await popup.locator("#" + id).check();
    await popup.locator("#status:has-text('Pair a client')").waitFor();
    const page = await context.newPage();
    await page.route("**/*", (route) =>
      route.fulfill({ contentType: "text/html", body: fixture }),
    );
    await page.goto("https://codeforces.com/contest/1900/problem/A");
    await page.getByRole("button", { name: "Exit focus" }).waitFor();
    assert(await page.locator("#header").isHidden());
    assert(await page.locator(".countdown").isVisible());
    assert(await page.getByRole("button", { name: "Copy sample" }).isVisible());
    await page.keyboard.press("Escape");
    assert(await page.locator("#header").isVisible());
    await page.getByRole("textbox").focus();
    await page.keyboard.press("Alt+v");
    assert(await page.getByRole("status").isHidden());
    await page.getByRole("textbox").blur();
    await page.keyboard.press("Alt+v");
    await page.getByRole("button", { name: "Copy terminal command" }).waitFor();
    assert.match(await page.getByRole("status").innerText(), /Pair a client/);
    await page.goto("https://codeforces.com/contest/1900/standings");
    await page.waitForLoadState("networkidle");
    assert.equal(await page.locator("[data-verd-ui]").count(), 0);
    console.log(
      "Passed: unpacked companion, focus, timer, input guard, fallback, non-problem page",
    );
  } finally {
    await context.close();
  }
}
smoke().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
