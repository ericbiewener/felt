import { expect } from "@playwright/test";
import type { Change } from "../src/data/journal";
import { openSession, test } from "./accounts";
import { localSupabase } from "./local-supabase";

test("signed-in journals persist privately and stale edits roll back together", async ({
  page,
  accounts,
}) => {
  const a = await accounts.create(),
    b = await accounts.create();
  await openSession(page, a.session);
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(3);
  const today = page.locator('button[aria-current="date"]');
  const date = (await today.getAttribute("id"))?.slice(4);
  if (!date) throw Error("Missing current day");
  await today.click();
  await page.getByRole("radio", { name: "Mood 6" }).check();
  await page.getByLabel("Notes", { exact: true }).fill("A private entry");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const entry = { mood: 6, notes: "A private entry" };
  expect(
    (await a.client.from("mood_entries").select("mood,notes").single()).data,
  ).toEqual(entry);
  expect((await b.client.from("mood_entries").select()).data).toEqual([]);
  expect((await a.passwordClient.from("mood_entries").select()).data).toEqual(
    [],
  );
  const denied = await b.client
    .from("mood_entries")
    .insert({ user_id: a.owner, entry_date: date, ...entry });
  expect(denied.error?.code).toBe("42501");
  const change = {
    date,
    before: entry,
    after: { mood: 8, notes: "Another device" },
  };
  const rpc = (changes: Change[]) =>
    a.client.rpc("save_mood_entries", { expected_owner: a.owner, changes });
  expect((await rpc([change])).error).toBeNull();
  expect((await rpc([change])).error).toBeNull();
  const conflict = await rpc([
    {
      date: date === "2000-01-01" ? "2000-01-02" : "2000-01-01",
      before: null,
      after: entry,
    },
    { ...change, after: entry },
  ]);
  expect(conflict.error?.code).toBe("40001");
  expect(
    (await a.client.from("mood_entries").select("mood,notes")).data,
  ).toEqual([change.after]);
  await page.reload();
  await expect(today).toHaveAccessibleName(/mood 8/);
  await today.click();
  await expect(page.getByLabel("Notes", { exact: true })).toHaveValue(
    "Another device",
  );
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Calendar menu" }).last().click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await expect(today).toHaveCount(0);
});

test("requests Google sign-in with PKCE and the Felt return URL", async ({
  page,
  baseURL,
}) => {
  const { API_URL } = localSupabase();
  await page.route(`${API_URL}/auth/v1/settings`, (route) =>
    route.fulfill({
      json: { external: { google: true } },
    }),
  );
  await page.route(`${API_URL}/auth/v1/authorize?**`, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>OAuth authorization request</title>",
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.waitForURL(`${API_URL}/auth/v1/authorize?**`);
  const params = new URL(page.url()).searchParams;
  expect(params.get("provider")).toBe("google");
  expect(params.get("redirect_to")).toBe(baseURL);
  expect(params.get("code_challenge_method")?.toLowerCase()).toBe("s256");
  expect(params.get("code_challenge")).toMatch(/^[a-zA-Z0-9_-]{43}$/);
});

test("a password session stays on the sign-in screen", async ({
  page,
  accounts,
}) => {
  const account = await accounts.create();
  await openSession(page, account.passwordSession);
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeEnabled();
  await expect(page.locator(".calendar-grid")).toHaveCount(0);
});
