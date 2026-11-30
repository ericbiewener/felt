import { expect, type Page } from "@playwright/test";
import { openSession, test } from "./accounts";

test.beforeEach(async ({ page, accounts }) => {
  const account = await accounts.create();
  await openSession(page, account.session);
});

async function expectAtBottom(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollHeight -
          window.innerHeight -
          window.scrollY,
      ),
    )
    .toBeLessThanOrEqual(1);
}

test("opens at the bottom in chronological order and marks days with notes", async ({
  page,
}) => {
  const today = page.locator('[aria-current="date"]');
  await expect(today).toBeInViewport();
  const months = await page
    .locator(".month")
    .evaluateAll((nodes) => nodes.map((n) => n.id));
  expect(months).toHaveLength(3);
  expect(months).toEqual([...months].sort());
  await expectAtBottom(page);
  const dot = today.locator(".note-dot");
  await expect(dot).toHaveCount(0);
  await today.click();
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByRole("alert")).toContainText("Choose a mood");
  await page.getByRole("radio", { name: "Mood 8" }).check();
  await page
    .getByLabel("Notes", { exact: true })
    .fill("Quiet morning.\n\nWent for a walk.");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(dot).toBeVisible();
  await expect(dot).toHaveCSS("background-color", "rgba(255, 255, 255, 0.6)");
  await expect(today).toHaveAccessibleName(/has a note/);
  await expect(today).toHaveCSS("background-color", "rgb(30, 110, 52)");
  await page.reload();
  await expect(dot).toBeVisible();
  await today.click();
  await expect(page.getByRole("radio", { name: "Mood 8" })).toBeChecked();
  await expect(page.getByLabel("Notes", { exact: true })).toHaveValue(
    "Quiet morning.\n\nWent for a walk.",
  );
  await page.getByLabel("Notes", { exact: true }).fill("  ");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(today).toHaveAccessibleName(/mood 8 of 9$/);
  await expect(dot).toHaveCount(0);
  await today.click();
  await page.getByRole("button", { name: "Delete entry" }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(today).toHaveAccessibleName(/no entry/);
});

test("jumps to dates outside existing months and keeps the selected month in view", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Calendar menu" }).last().click();
  await page.getByRole("menuitem", { name: "Go to date…" }).click();
  await page.getByLabel("Date", { exact: true }).fill("2022-12-01");
  await page.getByRole("button", { name: "Open day" }).click();
  await expect(
    page.getByRole("dialog", { name: "Thursday, December 1, 2022" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("#day-2022-12-01")).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("keeps the first month and day editor clear of Android system bars", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 393, height: 430 });
  const client = await context.newCDPSession(page);
  await client.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { top: 40, bottom: 24 },
  });
  const firstMonth = page.getByRole("heading", { level: 2 }).first();
  await expect(firstMonth).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  expect((await firstMonth.boundingBox())?.y).toBeGreaterThanOrEqual(60);
  await page.locator(".day").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const bounds = await dialog.boundingBox();
  if (!bounds) throw Error("Missing day editor");
  expect(bounds.y).toBeGreaterThanOrEqual(40);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(430 - 24);
});
