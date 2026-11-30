export type Entry = { mood: number; notes: string };
export type Journal = Record<string, Entry>;
export type Change = {
  date: string;
  before: Entry | null;
  after: Entry | null;
};

export const colors = [
  "#8C1C1C",
  "#B83030",
  "#C86828",
  "#D4AE78",
  "#CCBEA0",
  "#A2C28A",
  "#4A9E54",
  "#1E6E34",
  "#1A98B4",
];

export function dateKey(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function localDate(key: string) {
  return new Date(`${key}T12:00:00`);
}

export function isDateKey(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !value.startsWith("0000") &&
    dateKey(localDate(value)) === value
  );
}

export function daysInMonth(month: string) {
  const last = localDate(`${month}-01`);
  last.setMonth(last.getMonth() + 1, 0);
  return last.getDate();
}

const fullDate = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

export function recentMonths(today: string) {
  const day = localDate(today);
  day.setDate(1);
  return Array.from({ length: 3 }, () => {
    const month = dateKey(day).slice(0, 7);
    day.setMonth(day.getMonth() - 1);
    return month;
  });
}

export function describeDate(date: string) {
  return fullDate.format(localDate(date));
}

export function changesBetween(previous: Journal, next: Journal): Change[] {
  const changes: Change[] = [];
  for (const date of new Set([
    ...Object.keys(previous),
    ...Object.keys(next),
  ])) {
    const before = previous[date] ?? null;
    const after = next[date] ?? null;
    if (before?.mood !== after?.mood || before?.notes !== after?.notes) {
      changes.push({ date, before, after });
    }
  }
  return changes;
}

export function applyChanges(entries: Journal, changes: Change[]) {
  const updated = { ...entries };
  for (const { date, after } of changes) {
    if (after) updated[date] = after;
    else delete updated[date];
  }
  return updated;
}

const frontmatter = "---\nmood-tracker: true\n---";
export function toMarkdown(entries: Journal) {
  return `${[
    frontmatter,
    ...Object.keys(entries)
      .sort()
      .map((date) => {
        const { mood } = entries[date];
        // Escape note lines that would otherwise start another Obsidian entry.
        const notes = entries[date].notes.replace(
          /^(\\*## \d{4}-\d{2}-\d{2}[ \t]*)$/gm,
          "\\$1",
        );
        return `## ${date}\n\n- Mood: ${mood}${notes ? `\n\n${notes}` : ""}`;
      }),
  ].join("\n\n")}\n`;
}

export function fromMarkdown(content: string): Journal {
  const entries: Journal = {};
  const text = content.replace(/\r\n?/g, "\n");
  const headings = [...text.matchAll(/^## (\d{4}-\d{2}-\d{2})[ \t]*$/gm)];
  if (!headings.length && text.trim() && text.trim() !== frontmatter) {
    throw Error(
      "Use a date heading such as ## 2026-09-01 followed by - Mood: 7.",
    );
  }
  for (const [index, heading] of headings.entries()) {
    const date = heading[1];
    if (!isDateKey(date)) throw Error(`Invalid date in the journal: ${date}`);
    if (entries[date]) throw Error(`The journal has two headings for ${date}.`);
    const section = text.slice(
      heading.index + heading[0].length,
      headings[index + 1]?.index,
    );
    const mood = section.match(/^- Mood: (\d+)[ \t]*$/m);
    if (!mood || !/^[1-9]$/.test(mood[1]))
      throw Error(`Choose a mood from 1 to 9 for ${date}.`);
    entries[date] = {
      mood: Number(mood[1]),
      notes: section
        .slice((mood.index ?? 0) + mood[0].length)
        .trim()
        .replace(/^\\(\\*## \d{4}-\d{2}-\d{2}[ \t]*)$/gm, "$1"),
    };
  }
  return entries;
}
