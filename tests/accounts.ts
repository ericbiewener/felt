import { execFileSync } from "node:child_process";
import { test as base, expect, type Page } from "@playwright/test";
import { createClient, type Session } from "@supabase/supabase-js";
import type { Database } from "../src/data/database.types";
import { localSupabase } from "./local-supabase";

function makeAccounts() {
  const env = localSupabase();
  const options = { auth: { autoRefreshToken: false, persistSession: false } };
  const admin = createClient<Database>(
    env.API_URL,
    env.SERVICE_ROLE_KEY,
    options,
  );
  const ids: string[] = [];
  async function create() {
    const email = `${crypto.randomUUID()}@example.test`,
      password = crypto.randomUUID();
    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (created.error) throw created.error;
    const owner = created.data.user.id;
    ids.push(owner);
    const passwordClient = createClient<Database>(
      env.API_URL,
      env.PUBLISHABLE_KEY,
      options,
    );
    const login = await passwordClient.auth.signInWithPassword({
      email,
      password,
    });
    if (login.error || !login.data.session) throw login.error;
    const session = login.data.session;
    // Issue a Google-session fixture with the local test stack's signing key.
    const claims = JSON.parse(
      Buffer.from(session.access_token.split(".")[1], "base64url").toString(),
    );
    claims.app_metadata = { provider: "email", providers: ["email", "google"] };
    claims.amr = [{ method: "oauth", timestamp: claims.iat }];
    const token = execFileSync(
      "supabase",
      [
        "gen",
        "bearer-jwt",
        "--role",
        "authenticated",
        "--sub",
        owner,
        "--payload",
        JSON.stringify(claims),
      ],
      { encoding: "utf8", input: "\n", stdio: ["pipe", "pipe", "pipe"] },
    ).trim();
    const client = createClient<Database>(env.API_URL, env.PUBLISHABLE_KEY, {
      accessToken: async () => token,
    });
    return {
      owner,
      passwordClient,
      passwordSession: session,
      client,
      session: { ...session, access_token: token },
    };
  }
  async function cleanup() {
    for (const id of ids)
      expect.soft((await admin.auth.admin.deleteUser(id)).error).toBeNull();
  }
  return { create, cleanup };
}

export const test = base.extend<{ accounts: ReturnType<typeof makeAccounts> }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires destructuring for a fixture with no dependencies.
  accounts: async ({}, use) => {
    const accounts = makeAccounts();
    try {
      await use(accounts);
    } finally {
      await accounts.cleanup();
    }
  },
});

export async function openSession(page: Page, session: Session) {
  await page.addInitScript((s) => {
    if (!sessionStorage.getItem("initialized")) {
      localStorage.setItem("sb-127-auth-token", JSON.stringify(s));
      sessionStorage.setItem("initialized", "1");
    }
  }, session);
  await page.goto("/");
}
