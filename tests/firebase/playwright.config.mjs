import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  timeout: 300_000,
  reporter: "list",
  use: { baseURL: "http://localhost:8124/", serviceWorkers: "block" },
  webServer: { command: "node tools/serve.mjs", cwd: "../..", env: { PORT: "8124" }, url: "http://localhost:8124/", reuseExistingServer: false },
});
