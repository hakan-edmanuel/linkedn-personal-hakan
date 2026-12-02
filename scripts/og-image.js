const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("@playwright/test");

const root = path.resolve(__dirname, "..");
const portrait = fs
  .readFileSync(path.join(root, "assets/images/hakan.jpg"))
  .toString("base64");
const output = path.join(root, "assets/images/og-cover.jpg");

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@700;800&display=swap"
      rel="stylesheet"
    />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body {
        width: 1200px;
        height: 630px;
        overflow: hidden;
        background: #f3f1e9;
        color: #17221b;
        font-family: "Manrope", system-ui, sans-serif;
      }
      .wrap {
        display: flex;
        flex-direction: column;
        height: 100%;
        padding: 52px 64px 40px;
      }
      .eyebrow {
        display: flex;
        align-items: center;
        gap: 10px;
        color: #5d6a61;
        font-family: "DM Mono", monospace;
        font-size: 15px;
        letter-spacing: 0.14em;
        text-transform: uppercase;
      }
      .eyebrow::before {
        content: "";
        width: 9px;
        height: 9px;
        background: #f47d4d;
      }
      .stage {
        display: flex;
        flex: 1;
        align-items: center;
        justify-content: space-between;
        gap: 40px;
      }
      h1 {
        font-size: 100px;
        font-weight: 800;
        letter-spacing: -0.055em;
        line-height: 0.9;
      }
      .mark {
        display: inline-block;
        padding: 0 0.06em 0.05em;
        background: #d8f36a;
      }
      .role {
        max-width: 26ch;
        margin-top: 24px;
        font-size: 19px;
        font-weight: 700;
        letter-spacing: -0.01em;
        line-height: 1.4;
      }
      .portrait {
        position: relative;
        flex: none;
        width: 280px;
      }
      .portrait::before {
        content: "";
        position: absolute;
        inset: 16px -16px -16px 16px;
        border: 1px solid #17221b;
        background: #d8f36a;
      }
      .portrait img {
        position: relative;
        width: 100%;
        height: 356px;
        padding: 8px;
        border: 1px solid #17221b;
        background: #fbfaf5;
        object-fit: cover;
        object-position: top center;
      }
      .foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 26px;
        padding-top: 18px;
        border-top: 1px solid rgba(23, 34, 27, 0.35);
        color: #5d6a61;
        font-family: "DM Mono", monospace;
        font-size: 14px;
        letter-spacing: 0.07em;
        text-transform: uppercase;
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <p class="eyebrow">Portfolio — Jakarta, ID</p>
      <div class="stage">
        <div>
          <h1>Hakan<br />Shabran<br /><span class="mark">Hutagaol.</span></h1>
          <p class="role">Junior full stack Web Developer · Technology &amp; entrepreneurship</p>
        </div>
        <div class="portrait">
          <img src="data:image/jpeg;base64,${portrait}" alt="" />
        </div>
      </div>
      <div class="foot">
        <span>hakanshabran828@gmail.com</span>
        <span>linkedin.com/in/hakan-shabran-hutagaol</span>
      </div>
    </div>
  </body>
</html>`;

async function launchBrowser() {
  try {
    return await chromium.launch();
  } catch {
    // Local setups often only have the system Chrome, not Playwright's own build.
    return chromium.launch({ channel: "chrome" });
  }
}

(async () => {
  const browser = await launchBrowser();
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });

  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: output, type: "jpeg", quality: 92 });

  await browser.close();
  console.log(`Wrote ${path.relative(root, output)}`);
})();
