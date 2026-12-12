// Read-only compatibility tests using the same saved pages as Verd's Go
// parsers. Block remote resources, form submission and the site's own JS.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

module.exports = async function checkCapturedPages(context) {
  const page = await context.newPage();
  const pages = new Map([
    [
      "https://codeforces.com/problemset/problem/1900/A",
      "scrape/testdata/1900A.html",
    ],
    [
      "https://codeforces.com/problemset/problem/1/A",
      "scrape/testdata/1A.html",
    ],
    ["https://cses.fi/problemset/task/1070/", "cses/testdata/task1070.html"],
  ]);
  try {
    await page.route("**/*", (route) => {
      const request = route.request();
      const file = pages.get(request.url());
      if (
        !file ||
        !request.isNavigationRequest() ||
        request.frame() !== page.mainFrame()
      )
        return route.abort();
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        headers: {
          "Content-Security-Policy":
            "default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'",
        },
        body: fs.readFileSync(path.join(__dirname, "../internal", file)),
      });
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    await page.goto("https://codeforces.com/problemset/problem/1900/A");
    await button("Exit focus").waitFor();
    assert.equal(await button("Copy sample").count(), 2);
    assert(await page.locator(".contest-state-phase").first().isVisible());
    const native = page.locator("#sidebar .tag-box").first();
    const inline = page.locator("[data-verd-tags]");
    assert(await native.isHidden());
    assert.equal(await inline.count(), 0);
    await button("Show tags").click();
    await inline.waitFor();
    assert.match(await inline.textContent(), /greedy/);
    assert(await native.isHidden());
    await page.keyboard.press("Escape");
    assert(await native.isVisible());
    assert(await inline.isHidden());
    await button("Hide tags").click();
    await button("Show tags").waitFor();
    assert(await native.isHidden());
    assert.equal(await inline.count(), 0);

    await page.goto("https://codeforces.com/problemset/problem/1/A");
    await button("Solve in Verd").waitFor();
    assert.equal(await button("Copy sample").count(), 2);
    await page.goto("https://cses.fi/problemset/task/1070/");
    await button("Solve in Verd").waitFor();
    assert.equal(await button("Copy sample").count(), 4);
    assert.equal(await button("Show tags").count(), 0);
    assert.equal(
      await page.locator("html.verd-reader .content .md").count(),
      1,
    );
    console.log(
      "Passed: saved Codeforces 1900A and 1A, CSES 1070, focused tag reveal and restore",
    );
  } finally {
    await page.close();
  }
};
