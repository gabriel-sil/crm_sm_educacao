process.env.PLAYWRIGHT_BROWSERS_PATH = "0";
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({ testDir: "./e2e", timeout: 30_000, retries: 0, use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" }, webServer: { command: "pnpm dev --port 3100", url: "http://127.0.0.1:3100/oportunidades", reuseExistingServer: true, timeout: 60_000, env: { NEXT_DIST_DIR: ".next-e2e", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "" } }, projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["iPhone 13"] } }] });
