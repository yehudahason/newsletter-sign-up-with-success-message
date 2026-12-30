const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");
const { resolve, extname, sep } = require("node:path");
const { chromium } = require("playwright");

const root = resolve(__dirname, "../..");
const base = "/newsletter-sign-up-with-success-message/";
const mime = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ttf": "font/ttf",
};
let server, browser, url;

before(async () => {
  browser = await chromium.launch();
  server = createServer(async (req, res) => {
    const pathname = new URL(req.url, "http://localhost").pathname;
    const path = resolve(root, pathname.slice(base.length) || "index.html");
    if (!pathname.startsWith(base) || !path.startsWith(root + sep) || !mime[extname(path)]) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(path);
      res.writeHead(200, { "Content-Type": mime[extname(path)] }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  url = "http://127.0.0.1:" + server.address().port + base;
});

after(async () => {
  await browser?.close();
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
});

async function open(t, viewport = { width: 1440, height: 900 }, options = {}) {
  const page = await browser.newPage({ viewport, ...options });
  t.after(() => page.close());
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function focused(locator) {
  assert.ok(await locator.evaluate(el => el === document.activeElement));
}

async function focusVisible(locator) {
  assert.ok(await locator.evaluate(el => {
    const css = getComputedStyle(el);
    return css.outlineStyle !== "none" && parseFloat(css.outlineWidth) >= 2;
  }));
}

async function subscribe(page, email = "reader@example.com") {
  await page.getByRole("textbox", { name: "Email address" }).fill(email);
  await page.getByRole("button", { name: "Subscribe to monthly newsletter" }).click();
  await page.waitForURL("**/success.html");
}

async function audit(page) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const violations = await page.evaluate(async () => {
    const result = await axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } });
    return result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }));
  });
  assert.deepEqual(violations, []);
}

test("keyboard-only validation, correction, confirmation, and dismissal", async t => {
  const page = await open(t);
  const input = page.getByRole("textbox", { name: "Email address", exact: true });
  const submit = page.getByRole("button", { name: "Subscribe to monthly newsletter" });
  await page.keyboard.press("Tab");
  await focused(input);
  await focusVisible(input);
  await page.keyboard.press("Tab");
  await focused(submit);
  await focusVisible(submit);
  await page.keyboard.press("Enter");
  await focused(input);
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  assert.equal(await input.getAttribute("aria-describedby"), "email-error");
  assert.equal(await page.locator("#email-error").textContent(), "Valid email required");

  await page.keyboard.type("invalid");
  await page.keyboard.press("Enter");
  await focused(input);
  await input.fill("reader+newsletter@example.com");
  assert.equal(await input.getAttribute("aria-invalid"), null);
  assert.equal(await page.locator("#email-error").textContent(), "");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/success.html");
  assert.equal(await page.locator("#result-email").textContent(), "reader+newsletter@example.com");
  await focused(page.getByRole("heading", { level: 1 }));
  await page.reload();
  assert.equal(await page.locator("#result-email").textContent(), "reader+newsletter@example.com");
  await page.keyboard.press("Tab");
  const dismiss = page.getByRole("button", { name: "Dismiss message" });
  await focused(dismiss);
  await focusVisible(dismiss);
  await page.keyboard.press("Enter");
  await page.waitForURL("**/index.html");
  assert.equal(await page.evaluate(() => sessionStorage.getItem("newsletter-email")), null);

  await page.goto(url + "success.html", { waitUntil: "commit" });
  await page.waitForURL("**/index.html");
  assert.equal(await input.count(), 1);
});

async function checkLayout(page) {
  const layout = await page.evaluate(() => {
    const main = document.querySelector("main");
    const footer = document.querySelector("footer");
    const card = main.getBoundingClientRect();
    const targets = main.querySelectorAll("h1, p:not(.form-error:empty), li, label, input, button, picture");
    const clipped = [...targets].some(element => {
      if (!element.getClientRects().length) return false;
      const rect = element.getBoundingClientRect();
      return rect.top < card.top - 1 || rect.bottom > card.bottom + 1 ||
        rect.left < card.left - 1 || rect.right > card.right + 1;
    });
    return {
      overflow: document.documentElement.scrollWidth > innerWidth,
      clipped,
      overlap: footer.getBoundingClientRect().top < card.bottom - 1,
    };
  });
  assert.deepEqual(layout, { overflow: false, clipped: false, overlap: false });
}

test("responsive layout, illustrations and content reflow on both pages", async t => {
  const sizes = [
    [320, 450], [375, 812], [390, 844], [568, 320],
    [599, 900], [600, 900], [768, 1024], [959, 900],
    [960, 900], [1024, 600], [1440, 900],
  ];
  for (const [width, height] of sizes) {
    const page = await open(t, { width, height });
    const image = page.locator(".signup-illustration img");
    const expected = width >= 960 ? "desktop" : width >= 600 ? "tablet" : "mobile";
    assert.match(await image.evaluate(el => el.currentSrc), new RegExp(expected + "\\.svg$"));
    assert.ok(await image.evaluate(el => el.complete && el.naturalWidth > 0));

    await checkLayout(page);
    if (width < 600) {
      const card = await page.locator("main").boundingBox();
      assert.ok(Math.abs(card.x) <= 1 && Math.abs(card.width - width) <= 1,
        "Mobile signup card should use the full viewport width");
    }

    await page.getByRole("button", { name: "Subscribe to monthly newsletter" }).click();
    await checkLayout(page);
    await subscribe(page, "a".repeat(64) + "@" + "b".repeat(40) + ".example.com");
    await page.evaluate(() => document.fonts.ready);
    await checkLayout(page);
    if (width < 600) {
      const card = await page.locator("main").boundingBox();
      assert.ok(Math.abs(card.x) <= 1 && Math.abs(card.width - width) <= 1,
        "Mobile confirmation card should use the full viewport width");
      assert.ok(card.height >= height - 1,
        "Confirmation card should fill the viewport or expand to fit content");
    }
    await page.getByRole("button", { name: "Dismiss message" }).click();
    await page.waitForURL("**/index.html");
    await page.close();
  }
});

test("200% text resizing keeps the sign-up form and confirmation usable", async t => {
  for (const [width, height] of [[320, 568], [768, 600], [1024, 600]]) {
    const page = await open(t, { width, height });
    await page.addStyleTag({ content: "html { font-size: 200%; }" });
    await page.getByRole("button", { name: "Subscribe to monthly newsletter" }).click();
    await checkLayout(page);
    await subscribe(page, "a".repeat(64) + "@" + "b".repeat(40) + ".example.com");
    await page.addStyleTag({ content: "html { font-size: 200%; }" });
    await checkLayout(page);
    await page.getByRole("button", { name: "Dismiss message" }).click();
    await page.waitForURL("**/index.html");
    await page.close();
  }
});

test("axe WCAG A/AA audit for initial, invalid, and success states", async t => {
  const page = await open(t);
  await audit(page);
  await page.getByRole("button", { name: "Subscribe to monthly newsletter" }).click();
  await audit(page);
  await subscribe(page);
  await audit(page);
});

test("forced colors preserves keyboard focus and button boundaries", async t => {
  const page = await open(t, undefined, { forcedColors: "active" });
  await page.keyboard.press("Tab");
  await focusVisible(page.getByRole("textbox", { name: "Email address" }));
  await page.keyboard.press("Tab");
  const submit = page.getByRole("button", { name: "Subscribe to monthly newsletter" });
  await focusVisible(submit);
  assert.ok(await submit.evaluate(el => getComputedStyle(el).borderStyle !== "none"));
});

test("both cards are centered in a desktop viewport with room for the footer", async t => {
  const page = await open(t, { width: 1440, height: 1080 });

  async function checkCenter() {
    const { x, y, width, height } = await page.locator("main").boundingBox();
    assert.ok(Math.abs(x + width / 2 - 720) <= 1);
    assert.ok(Math.abs(y + height / 2 - 540) <= 1);
    const footer = await page.locator("footer").boundingBox();
    assert.ok(footer.y >= y + height);
  }

  await checkCenter();
  await subscribe(page);
  await page.evaluate(() => document.fonts.ready);
  await checkCenter();
});
