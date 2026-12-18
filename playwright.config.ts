import { defineConfig } from "@playwright/test";

// Two suites live under e2e/:
//  - e2e/checks/   accessibility (axe) and mobile layout checks. They run against
//                  a FAKE Supabase (scripts/render-test/mock.mjs), so they need no
//                  database and run in CI on every push.
//  - e2e/journeys/ each role's full journey. They need a dedicated TEST Supabase
//                  project (never the live one) and are skipped unless the E2E_*
//                  variables are set. See e2e/README.md.
//
// The app is built with the fake Supabase address baked in (NEXT_PUBLIC_* values
// are fixed at build time): `npm run e2e:build` then `npm run e2e`.
const MOCK_URL = "http://localhost:54399";
const PORT = Number(process.env.E2E_PORT ?? 3123);

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Locally the installed Microsoft Edge is used (no browser download). CI sets
    // E2E_CHANNEL="" and installs Playwright's own Chromium.
    channel: process.env.E2E_CHANNEL === undefined ? "msedge" : process.env.E2E_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "checks", testDir: "./e2e/checks" },
    { name: "journeys", testDir: "./e2e/journeys" },
  ],
  webServer: process.env.E2E_NO_SERVER
    ? undefined
    : [
        { command: "node scripts/render-test/mock.mjs", url: `${MOCK_URL}/__log`, reuseExistingServer: true, timeout: 30_000 },
        {
          command: `npx next start -p ${PORT}`,
          url: `http://localhost:${PORT}/login`,
          reuseExistingServer: true,
          timeout: 60_000,
          env: { NEXT_PUBLIC_SUPABASE_URL: MOCK_URL, IP_HASH_SALT: "e2e-only-salt" },
        },
      ],
});
