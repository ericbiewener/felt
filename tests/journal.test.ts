import { expect, it } from "vitest";
import {
  applyChanges,
  daysInMonth,
  isDateKey,
  recentMonths,
} from "../src/data/journal";

it("preserves unrelated entries when saving or deleting a day", () => {
  const date = "2024-02-29";
  const entry = { mood: 4, notes: "A walk." };
  const otherDays = { "2027-01-01": { mood: 7, notes: "Other device" } };
  const saved = applyChanges(otherDays, [{ date, before: null, after: entry }]);
  expect(saved).toEqual({ ...otherDays, [date]: entry });
  expect(applyChanges(saved, [{ date, before: entry, after: null }])).toEqual(
    otherDays,
  );
});

it("lays out leap months and recent months across a year boundary using local dates", () => {
  expect(daysInMonth("2024-02")).toBe(29);
  expect(daysInMonth("2026-02")).toBe(28);
  expect(isDateKey("2026-04-31")).toBe(false);
  expect(recentMonths("2026-01-01")).toEqual(["2026-01", "2025-12", "2025-11"]);
});
