import { describe, expect, it } from "vitest";
import {
  applyChanges,
  changesBetween,
  daysInMonth,
  fromMarkdown,
  isDateKey,
  recentMonths,
  toMarkdown,
} from "../src/data/journal";

describe("Obsidian journals", () => {
  const entries = {
    "2024-02-29": {
      mood: 9,
      notes: "A walk.\n\n- Sunshine\n- Friends\n## 2024-04-01\n\\## 2024-05-01",
    },
    "2026-11-30": { mood: 1, notes: "" },
  };
  it("round-trips all notes, orders dates, and reads files without frontmatter or with CRLF", () => {
    const markdown = toMarkdown(entries);
    expect(fromMarkdown(markdown)).toEqual(entries);
    expect(
      fromMarkdown(
        markdown.slice(markdown.indexOf("## ")).replaceAll("\n", "\r\n"),
      ),
    ).toEqual(entries);
    expect(fromMarkdown(toMarkdown({}))).toEqual({});
  });
  it("detects invalid dates, scores and duplicate days before writing anything", () => {
    for (const text of [
      "## 2026-02-29\n- Mood: 4",
      "## 2024-02-29\n- Mood: 10",
      "## 2024-02-29\nnotes",
      `${toMarkdown(entries)}\n## 2024-02-29\n- Mood: 1`,
    ]) {
      expect(() => fromMarkdown(text)).toThrow();
    }
  });
  it("preserves unrelated edits when applying a Markdown change", () => {
    const after = { "2024-02-29": { mood: 4, notes: "Updated" } };
    const remote = {
      ...entries,
      "2027-01-01": { mood: 7, notes: "Other device" },
    };
    expect(applyChanges(remote, changesBetween(entries, after))).toEqual({
      ...after,
      "2027-01-01": remote["2027-01-01"],
    });
  });
});

it("lays out leap months and recent months across a year boundary using local dates", () => {
  expect(daysInMonth("2024-02")).toBe(29);
  expect(daysInMonth("2026-02")).toBe(28);
  expect(isDateKey("2026-04-31")).toBe(false);
  expect(recentMonths("2026-01-01")).toEqual(["2026-01", "2025-12", "2025-11"]);
});
