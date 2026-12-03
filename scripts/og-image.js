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
      href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT,WONK@9..144,300..900,0..100,0..1&family=IBM+Plex+Mono:wght@400;500&family=Instrument+Sans:wght@400..700&display=swap"
      rel="stylesheet"
    />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body {
        width: 1200px;
        height: 630px;
        overflow: hidden;
        background: #f4f1ea;
        color: #1c1a17;
        font-family: "Instrument Sans", system-ui, sans-serif;
      }
      .wrap {
        display: flex;
        flex-direction: column;
        height: 100%;
        padding: 54px 64px 38px;
      }
      .eyebrow {
        color: #655f54;
        font-family: "IBM Plex Mono", monospace;
        font-size: 14px;
        letter-spacing: 0.14em;
        text-transform: uppercase;
      }
      .stage {
        display: flex;
        flex: 1;
        align-items: center;
        justify-content: space-between;
        gap: 56px;
      }
      h1 {
        font-family: "Fraunces", Georgia, serif;
        font-size: 92px;
        font-weight: 500;
        font-variation-settings: "SOFT" 30, "WONK" 0;
        letter-spacing: -0.035em;
        line-height: 0.96;
      }
      .role {
        max-width: 24ch;
        margin-top: 28px;
        font-size: 19px;
        font-weight: 500;
        line-height: 1.45;
      }
      .portrait {
        flex: none;
        width: 248px;
        height: 320px;
        object-fit: cover;
        object-position: top center;
      }
      .foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-top: 16px;
        border-top: 1px solid #d9d2c4;
        color: #655f54;
        font-family: "IBM Plex Mono", monospace;
        font-size: 13px;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <p class="eyebrow">Portfolio — Jakarta, ID</p>
      <div class="stage">
        <div>
          <h1>Hakan Shabran<br />Hutagaol.</h1>
          <p class="role">
            Junior full stack Web Developer<br />Technology &amp; entrepreneurship
          </p>
        </div>
        <img class="portrait" src="data:image/jpeg;base64,${portrait}" alt="" />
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
