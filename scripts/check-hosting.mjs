import { loadEnv } from "vite";

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = loadEnv(
  "production",
  process.cwd(),
);
if (!url && !key) {
  console.log(
    "Deploying the sign-in screen. A hosted Supabase connection is required to open the calendar.",
  );
} else if (
  !url ||
  new URL(url).protocol !== "https:" ||
  !key?.startsWith("sb_publishable_")
) {
  throw Error(
    "Set Felt’s HTTPS VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY before deploying.",
  );
}
