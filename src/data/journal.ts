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

export function applyChanges(entries: Journal, changes: Change[]) {
  const updated = { ...entries };
  for (const { date, after } of changes) {
    if (after) updated[date] = after;
    else delete updated[date];
  }
  return updated;
}
