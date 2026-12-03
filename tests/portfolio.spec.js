const fs = require("node:fs");
const path = require("node:path");
const { test, expect } = require("@playwright/test");

const root = path.resolve(__dirname, "..");

function listFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(file) : [file];
  });
}

test.describe("portfolio page", () => {
  test("loads without console errors and exposes every navigation target", async ({ page }) => {
    const errors = [];

    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");

    await expect(page).toHaveTitle(/Hakan Shabran Hutagaol/);
    await expect(page.locator("h1")).toHaveCount(1);

    const anchors = await page.$$eval('a[href^="#"]', (links) => [
      ...new Set(links.map((link) => link.getAttribute("href").slice(1))),
    ]);

    expect(anchors.length).toBeGreaterThan(0);

    for (const id of anchors) {
      await expect(page.locator(`#${id}`), `#${id} should exist`).toHaveCount(1);
    }

    expect(errors).toEqual([]);
  });

  test("every image has alternative text", async ({ page }) => {
    await page.goto("/");

    const images = await page.$$eval("img", (nodes) =>
      nodes.map((node) => node.getAttribute("alt")),
    );

    expect(images.length).toBeGreaterThan(0);
    for (const alt of images) expect(alt).toBeTruthy();
  });

  test("local assets referenced by the page resolve", async ({ page, request }) => {
    await page.goto("/");

    const paths = await page.evaluate(() => [
      ...Array.from(document.images, (image) => image.getAttribute("src")),
      document.querySelector(".cv-link")?.getAttribute("href"),
    ]);

    for (const path of paths.filter(Boolean)) {
      const response = await request.get(path);
      expect(response.ok(), `${path} should resolve`).toBeTruthy();
    }
  });

  test("every file under assets is referenced by the site", () => {
    const sources = ["index.html", "assets/css/style.css", "assets/js/main.js"].map(
      (file) => fs.readFileSync(path.join(root, file), "utf8"),
    );

    for (const file of listFiles(path.join(root, "assets"))) {
      const relative = path.relative(root, file).split(path.sep).join("/");

      expect(
        sources.some((source) => source.includes(relative)),
        `${relative} is not referenced and should be removed`,
      ).toBe(true);
    }
  });

  test("external links use safe rel attributes", async ({ page }) => {
    await page.goto("/");

    const links = page.locator('a[target="_blank"]');
    const count = await links.count();

    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      await expect(links.nth(index)).toHaveAttribute("rel", /noopener/);
    }
  });

  test("contact details stay consistent across the page", async ({ page }) => {
    await page.goto("/");

    const mailtos = await page.$$eval('a[href^="mailto:"]', (links) =>
      links.map((link) => link.getAttribute("href")),
    );
    const copyEmail = await page.locator("[data-copy-email]").getAttribute("data-copy-email");

    expect(new Set(mailtos).size).toBe(1);
    expect(mailtos[0]).toBe(`mailto:${copyEmail}`);

    for (const selector of ['.social-link[href*="linkedin.com"]', '.social-link[href*="github.com"]']) {
      const hrefs = await page.$$eval(selector, (links) =>
        links.map((link) => link.getAttribute("href")),
      );
      expect(hrefs.length).toBeGreaterThan(0);
      expect(new Set(hrefs).size).toBe(1);
    }
  });

  test("mobile menu opens, closes with Escape, and keeps ARIA in sync", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    const nav = page.locator("#primary-nav");
    const toggle = page.locator(".nav-toggle");

    await expect(nav).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveAttribute("aria-label", "Open menu");

    await toggle.click();

    await expect(nav).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toHaveAttribute("aria-label", "Close menu");

    await page.keyboard.press("Escape");

    await expect(nav).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveAttribute("aria-label", "Open menu");
    await expect(page.locator("body")).not.toHaveClass(/menu-open/);
  });

  test("hamburger menu works at tablet width", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/");

    const nav = page.locator("#primary-nav");
    const toggle = page.locator(".nav-toggle");

    await expect(toggle).toBeVisible();
    await expect(nav).toBeHidden();

    await toggle.click();
    await expect(nav).toBeVisible();

    await nav.locator('a[href="#work"]').click();

    await expect(nav).toBeHidden();
    await expect(page.locator("body")).not.toHaveClass(/menu-open/);
  });

  test("reduced motion disables smooth scrolling and skips the reveal setup", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
    await expect(page.locator(".reveal").first()).toHaveCSS("opacity", "1");

    const revealArmed = await page.evaluate(() =>
      document.documentElement.classList.contains("reveal-ready"),
    );
    expect(revealArmed).toBe(false);
  });

  test("layout does not scroll horizontally", async ({ page }) => {
    await page.goto("/");

    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });

      await expect
        .poll(
          () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
          { message: `horizontal overflow at ${width}px` },
        )
        .toBeLessThanOrEqual(0);
    }
  });

  test("scroll progress and back-to-top respond to scrolling", async ({ page }) => {
    await page.goto("/");

    const progress = page.locator(".scroll-progress");
    const backToTop = page.locator(".to-top");
    const before = await progress.evaluate((element) => getComputedStyle(element).transform);

    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
    );

    await expect
      .poll(() => progress.evaluate((element) => getComputedStyle(element).transform))
      .not.toBe(before);
    await expect(backToTop).toBeVisible();

    await backToTop.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("active navigation follows the scrolled section", async ({ page }) => {
    await page.goto("/");

    const aboutLink = page.locator('.nav-list a[href="#about"]');
    await aboutLink.click();

    await expect
      .poll(() => aboutLink.getAttribute("aria-current"))
      .toBe("true");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("mobile navigation is usable", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto("/");

      const nav = page.locator("#primary-nav");

      await expect(page.locator(".nav-toggle")).toBeHidden();
      await expect(nav).toBeVisible();

      await nav.locator('a[href="#work"]').click();

      await expect(page).toHaveURL(/#work$/);
      await expect(page.locator("#work")).toBeInViewport();
    });
  });

  test("copy email gives feedback and copies the address", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");

    const button = page.locator("[data-copy-email]");
    const email = await button.getAttribute("data-copy-email");

    await button.click();

    await expect(page.locator("[data-copy-label]")).toHaveText("Copied");
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(email);
  });
});
