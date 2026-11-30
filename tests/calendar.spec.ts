import { expect } from "@playwright/test";
import { openSession, test } from "./accounts";

test.beforeEach(async ({ page, accounts }) => {
  const account = await accounts.create();
  await openSession(page, account.session);
});

test("opens the current month, saves a daily mood, and retains edits on reload", async ({
  page,
}) => {
  const today = page.locator('[aria-current="date"]');
  await expect(today).toBeInViewport();
  const months = await page
    .locator(".month")
    .evaluateAll((nodes) => nodes.map((n) => n.id));
  expect(months).toHaveLength(3);
  expect(months).toEqual([...months].sort().reverse());
  await today.click();
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByRole("alert")).toContainText("Choose a mood");
  await page.getByRole("radio", { name: "Mood 8" }).check();
  await page
    .getByLabel("Notes", { exact: true })
    .fill("Quiet morning.\n\nWent for a walk.");
  await page.getByRole("button", { name: "Save entry" }).click();
  const saved = today;
  await expect(saved).toHaveCSS("background-color", "rgb(30, 110, 52)");
  await page.reload();
  await saved.click();
  await expect(page.getByRole("radio", { name: "Mood 8" })).toBeChecked();
  await expect(page.getByLabel("Notes", { exact: true })).toHaveValue(
    "Quiet morning.\n\nWent for a walk.",
  );
  await page.getByRole("button", { name: "Delete entry" }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(today).toBeVisible();
});

test("imports an Obsidian file, downloads Markdown and opens days outside existing months", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Calendar menu" }).last().click();
  await page.getByRole("menuitem", { name: "Edit as Markdown" }).click();
  await page.locator("input[type=file]").setInputFiles({
    name: "journal.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("## 2024-02-29\n\n- Mood: 9\n\nA leap day.\n"),
  });
  await expect(page.getByLabel("Journal Markdown")).toHaveValue(/A leap day/);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toBe("Felt.md");
  await page.getByRole("button", { name: "Save changes" }).click();
  const leapDay = page.getByRole("button", {
    name: /Thursday, February 29, 2024, mood 9/,
  });
  await leapDay.click();
  await expect(page.getByLabel("Notes", { exact: true })).toHaveValue(
    "A leap day.",
  );
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Calendar menu" }).first().click();
  await page.getByRole("menuitem", { name: "Go to date…" }).click();
  await page.getByLabel("Date", { exact: true }).fill("2022-12-01");
  await page.getByRole("button", { name: "Open day" }).click();
  await expect(
    page.getByRole("dialog", { name: "Thursday, December 1, 2022" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
