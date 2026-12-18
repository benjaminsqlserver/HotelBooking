import { defineConfig } from "@playwright/test";

const isWin = process.platform === "win32";
const python = isWin ? "../backend/.venv/Scripts/python" : "../backend/.venv/bin/python";

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./global-setup.ts",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.BASE_URL || "http://localhost:3000",
    channel: process.env.PW_CHANNEL ?? "chrome",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `${python} ../backend/manage.py runserver 8000 --noreload`,
      url: "http://localhost:8000/api/hotels/",
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: "npm --prefix ../frontend run dev",
      url: "http://localhost:3000",
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
