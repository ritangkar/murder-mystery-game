import { defineConfig } from "@playwright/test";

// The site is served under a sub-path, as a GitHub Pages project site would be.
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  timeout: 1_200_000,
  workers: process.env.CI ? 2 : 3,
  reporter: "list",
  use: { actionTimeout: 15_000, baseURL: "http://localhost:8123/alibi/", serviceWorkers: "block", viewport: { width: 1366, height: 768 } },
  webServer: { command: "node tools/serve.mjs", env: { PORT: "8123", BASE: "/alibi/" }, url: "http://localhost:8123/alibi/", reuseExistingServer: false },
});
