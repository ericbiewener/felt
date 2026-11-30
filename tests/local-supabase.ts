import { execFileSync } from "node:child_process";
export function localSupabase(): {
  API_URL: string;
  PUBLISHABLE_KEY: string;
  SERVICE_ROLE_KEY: string;
} {
  const env = JSON.parse(
    execFileSync("supabase", ["status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }),
  );
  if (env.API_URL !== "http://127.0.0.1:55321")
    throw Error("Start the local Felt Supabase stack for this test.");
  return env;
}
