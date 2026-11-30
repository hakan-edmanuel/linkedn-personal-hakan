const { test, expect } = require("@playwright/test");

test.describe("portfolio", () => {
  test("loads without console errors and exposes every section", async ({ page }) => {
    const errors = [];

    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");

    await expect(page).toHaveTitle(/Hakan Shabran Hutagaol/);

    for (const id of ["home", "about", "focus", "stack", "work", "contact"]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }

    await expect(page.locator("h1")).toHaveCount(1);
    expect(errors).toEqual([]);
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

  test("external links use safe rel attributes", async ({ page }) => {
    await page.goto("/");

    const links = page.locator('a[target="_blank"]');
    const count = await links.count();

    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      await expect(links.nth(index)).toHaveAttribute("rel", /noopener/);
    }
  });

  test("mobile menu opens, closes with Escape, and keeps ARIA in sync", async ({
    page,
  }) => {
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

  test("layout does not scroll horizontally", async ({ page }) => {
    await page.goto("/");

    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(120);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );

      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test("scroll progress and back-to-top respond to scrolling", async ({ page }) => {
    await page.goto("/");

    const progress = page.locator(".scroll-progress");
    const before = await progress.evaluate((element) => getComputedStyle(element).transform);

    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
    );
    await page.waitForTimeout(300);

    const after = await progress.evaluate((element) => getComputedStyle(element).transform);
    const backToTop = page.locator(".to-top");

    expect(after).not.toBe(before);
    await expect(backToTop).toBeVisible();

    await backToTop.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("active navigation follows the scrolled section", async ({ page }) => {
    await page.goto("/");

    await page.locator('.nav-list a[href="#about"]').click();

    await expect
      .poll(() =>
        page.evaluate(
          () => document.querySelector('.nav-list a[href="#about"]')?.getAttribute("aria-current"),
        ),
      )
      .toBe("page");
  });

  test("copy email gives feedback and copies the address", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");

    const button = page.locator("[data-copy-email]");
    const email = await button.getAttribute("data-copy-email");

    await button.click();

    await expect(page.locator("[data-copy-label]")).toHaveText("Copied");
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(email);
  });
});
