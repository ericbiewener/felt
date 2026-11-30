import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import type { Change, Journal } from "./journal";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const backend =
  url && key
    ? createClient<Database>(url, key, {
        auth: { flowType: "pkce", persistSession: true },
      })
    : null;

export async function signIn() {
  if (!backend)
    throw Error("Google sign-in is awaiting the hosted journal connection.");
  const response = await fetch(`${url}/auth/v1/settings`, {
    headers: { apikey: key },
  });
  if (!response.ok)
    throw Error(
      "Could not reach the sign-in service. Try again when connected.",
    );
  if (!(await response.json()).external?.google)
    throw Error("Google sign-in is awaiting provider setup.");
  const { error } = await backend.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin },
  });
  if (error) throw error;
}

export async function loadEntries(owner: string): Promise<Journal> {
  if (!backend) throw Error("The journal service is unavailable.");
  const entries: Journal = {};
  let lastDate = "";
  for (;;) {
    let query = backend
      .from("mood_entries")
      .select("entry_date,mood,notes")
      .eq("user_id", owner)
      .order("entry_date")
      .limit(500);
    if (lastDate) query = query.gt("entry_date", lastDate);
    const { data, error } = await query;
    if (error) throw error;
    if (!data.length) return entries;
    for (const { entry_date, mood, notes } of data)
      entries[entry_date] = { mood, notes };
    lastDate = data[data.length - 1].entry_date;
  }
}

export async function saveEntries(owner: string, changes: Change[]) {
  if (!backend) throw Error("The journal service is unavailable.");
  const { data, error: authError } = await backend.auth.getSession();
  if (authError) throw authError;
  if (data.session?.user.id !== owner)
    throw Error("Your sign-in changed. Reopen your journal.");
  const { error } = await backend.rpc("save_mood_entries", {
    changes,
    expected_owner: owner,
  });
  if (error) throw error;
}

export function errorText(error: unknown) {
  return error && typeof error === "object" && "message" in error
    ? String(error.message)
    : "Something went wrong. Please try again.";
}

export type AccountIdentity = { id: string; email?: string };
export async function verifiedGoogleSession(token: string) {
  if (!backend) return null;
  const { data, error } = await backend.auth.getClaims(token);
  if (error) throw error;
  const claims = data?.claims;
  const providers: unknown = claims?.app_metadata?.providers ?? [
    claims?.app_metadata?.provider,
  ];
  if (
    !claims ||
    claims.iss !== `${url}/auth/v1` ||
    claims.aud !== "authenticated" ||
    claims.is_anonymous ||
    !claims.amr?.some(
      (entry) => (typeof entry === "string" ? entry : entry.method) === "oauth",
    ) ||
    !Array.isArray(providers) ||
    !providers.includes("google") ||
    providers.some(
      (provider) => !["google", "email", "phone"].includes(provider),
    )
  )
    return null;
  return { user: { id: claims.sub, email: claims.email }, expires: claims.exp };
}
