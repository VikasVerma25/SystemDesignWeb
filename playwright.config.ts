import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
// BASE_URL=https://… runs the suite against a deployed site instead of the local export.
const BASE_URL = process.env.BASE_URL;

/**
 * Runs against the production build (what Vercel serves), not the dev server:
 * no on-demand compiling, so parallel tests are stable. `npm run test:e2e` builds first.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: BASE_URL ?? `http://localhost:${PORT}`, trace: "on-first-retry" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: BASE_URL
    ? undefined
    : {
        command: `npx next start -p ${PORT}`,
        // Backstop: even an unfaked request can't reach Gemini (tests fake /api/ai-question in fixtures.ts).
        env: { GOOGLE_API_KEY: "" },
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
