import { loadEnv } from "vite";

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = loadEnv(
  "production",
  process.cwd(),
);
if (
  !url ||
  new URL(url).protocol !== "https:" ||
  !key?.startsWith("sb_publishable_")
) {
  throw Error(
    "Set Felt’s HTTPS VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY before deploying.",
  );
}
