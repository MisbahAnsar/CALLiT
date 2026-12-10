import { defineConfig } from "@playwright/test"

const database = process.env.DATABASE_URL || "postgres://postgres:postgres@127.0.0.1:5432/callit"

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  use: { baseURL: "http://127.0.0.1:3000" },
  webServer: {
    command: "pnpm db:migrate && pnpm dev --hostname 127.0.0.1 --port 3000",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...process.env,
      DATABASE_URL: database,
      CALLIT_FIXTURES: "1",
      NEXT_PUBLIC_CALLIT_FIXTURES: "1",
      SESSION_SECRET: "playwright-session-secret",
      CRON_SECRET: "playwright-cron-secret",
      NEXT_PUBLIC_SOLANA_CLUSTER: "devnet",
      NEXT_PUBLIC_APP_URL: "http://127.0.0.1:3000",
    },
  },
})
