import { defineConfig, devices } from "@playwright/test";

// Integration tests run the real app in a real browser, talking to the real backend.
// Start the backend first (see tests/integration/README.md), then run: npm run test:integration
const baseURL = process.env.FRONTEND_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests/integration",
  timeout: 60_000,
  // The steps build on each other (sign up, then log in, ...), so run them in order.
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Lets you use a Chrome that is already installed instead of downloading one.
        launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
      },
    },
  ],
  // Starts the frontend for you if it is not running yet.
  // API_URL tells the frontend where the backend is.
  webServer: {
    command: "npm run dev",
    url: `${baseURL}/login`,
    reuseExistingServer: true,
    timeout: 120_000,
    env: { API_URL: process.env.API_URL ?? "http://localhost:8000/api" },
  },
});
