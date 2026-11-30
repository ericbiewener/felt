import { defineConfig, devices } from "@playwright/test";
import { localSupabase } from "./tests/local-supabase";

const local = process.env.FELT_LOCAL_SUPABASE ? localSupabase() : null;
const port = local ? 4174 : 4173;
const url = `http://127.0.0.1:${port}`;
const integrationBuild = "node_modules/.cache/felt-integration";
const serve = local
  ? `pnpm exec vite build --mode integration --outDir ${integrationBuild} && pnpm exec vite preview --outDir ${integrationBuild}`
  : "pnpm preview";
export default defineConfig({
  testDir: "tests",
  testMatch: local ? "**/*.spec.ts" : "**/signin.spec.ts",
  timeout: 45000,
  use: {
    baseURL: url,
    channel: "chrome",
    ...devices["Pixel 7"],
    defaultBrowserType: "chromium",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `${serve} --host 127.0.0.1 --strictPort --port ${port}`,
    env: local
      ? {
          VITE_SUPABASE_URL: local.API_URL,
          VITE_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
        }
      : {},
    url,
    reuseExistingServer: false,
  },
});
