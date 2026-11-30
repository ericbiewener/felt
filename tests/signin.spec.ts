import { expect, test } from "@playwright/test";

test("signed-out visitors see sign-in even with a saved demo journal", async ({
  page,
}) => {
  await page.addInitScript(() =>
    sessionStorage.setItem(
      "felt.demo.journal.v1",
      JSON.stringify({ "2026-11-30": { mood: 6, notes: "Old tab" } }),
    ),
  );
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Felt mood calendar" }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Calendar menu" })).toHaveCount(
    0,
  );
});
