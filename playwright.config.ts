import { defineConfig, devices } from "@playwright/test";

// Tests de bout en bout (navigateur réel).
// - En CI : E2E_BASE_URL pointe sur le relais e2e/relay.mjs, qui sert le build de production
//   et relaie /api vers l'API AdonisJS, comme en production (même origine).
// - En local : sans E2E_BASE_URL, Playwright démarre `pnpm dev` (relais de dev vers API_URL).
const externalServer = Boolean(process.env.E2E_BASE_URL);
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:8080";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    locale: "fr-FR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: externalServer
    ? undefined
    : {
        command: "pnpm dev",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
