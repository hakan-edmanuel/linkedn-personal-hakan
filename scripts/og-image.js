const path = require("node:path");
const { chromium } = require("@playwright/test");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "assets/images/og-cover.jpg");

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Geist+Mono:wght@100..900&display=swap"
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
        font-family: "Geist", system-ui, sans-serif;
      }
      .wrap {
        display: flex;
        flex-direction: column;
        height: 100%;
        padding: 54px 64px 38px;
      }
      .eyebrow {
        color: #655f54;
        font-family: "Geist Mono", monospace;
        font-size: 14px;
        letter-spacing: 0.14em;
        text-transform: uppercase;
      }
      .stage {
        display: flex;
        flex: 1;
        align-items: flex-end;
        justify-content: space-between;
        gap: 56px;
        padding-bottom: 44px;
      }
      h1 {
        font-family: "Geist", system-ui, sans-serif;
        font-size: 92px;
        font-weight: 600;
        letter-spacing: -0.045em;
        line-height: 0.98;
      }
      .role {
        max-width: 24ch;
        margin-top: 24px;
        font-size: 19px;
        font-weight: 500;
        line-height: 1.45;
      }
      .services {
        width: 300px;
        flex: none;
        list-style: none;
        border-top: 1px solid #9a3412;
      }
      .services li {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 16px;
        padding: 13px 0;
        border-bottom: 1px solid #d9d2c4;
      }
      .services span {
        color: #655f54;
        font-family: "Geist Mono", monospace;
        font-size: 12px;
        letter-spacing: 0.08em;
      }
      .services b {
        font-size: 17px;
        font-weight: 500;
      }
      .foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-top: 16px;
        border-top: 1px solid #d9d2c4;
        color: #655f54;
        font-family: "Geist Mono", monospace;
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
          <p class="role">Web Developer &amp; Designer<br />Jakarta, Indonesia</p>
        </div>
        <ul class="services">
          <li><span>01</span><b>Web Development</b></li>
          <li><span>02</span><b>Web Design</b></li>
        </ul>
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
