const { defineConfig, devices } = require("@playwright/test");

const isCI = Boolean(process.env.CI);

module.exports = defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
  },
  webServer: {
    command: "node scripts/serve.js 4173",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !isCI,
  },
  projects: [
    {
      name: "chrome",
      use: {
        ...devices["Desktop Chrome"],
        // CI installs Playwright's Chromium; local runs use the installed Chrome.
        ...(isCI ? {} : { channel: "chrome" }),
      },
    },
  ],
});
