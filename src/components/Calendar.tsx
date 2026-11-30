import {
  CalendarDays,
  CalendarSearch,
  Ellipsis,
  FileText,
  LogOut,
} from "lucide-react";
import { DropdownMenu } from "radix-ui";
import {
  colors,
  daysInMonth,
  describeDate,
  type Journal,
  localDate,
} from "../data/journal";

export type MenuAction = "today" | "date" | "markdown" | "account";
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function MonthMenu({
  account,
  action,
}: {
  account: string;
  action: (action: MenuAction) => void;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="month-menu" aria-label="Calendar menu">
        <Ellipsis size={19} aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="menu"
          sideOffset={6}
          align="end"
          collisionPadding={12}
          onCloseAutoFocus={(event) => {
            if (document.querySelector('[role="dialog"]'))
              event.preventDefault();
          }}
        >
          <DropdownMenu.Label className="menu-label">
            <b>Felt</b>
            <span>{account}</span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator />
          <DropdownMenu.Item onSelect={() => action("today")}>
            <CalendarDays />
            Go to today
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => action("date")}>
            <CalendarSearch />
            Go to date…
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => action("markdown")}>
            <FileText />
            Edit as Markdown
          </DropdownMenu.Item>
          <DropdownMenu.Separator />
          <DropdownMenu.Item onSelect={() => action("account")}>
            <LogOut />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function Month({
  month,
  entries,
  today,
  account,
  openDay,
  action,
}: {
  month: string;
  entries: Journal;
  today: string;
  account: string;
  openDay: (date: string) => void;
  action: (action: MenuAction) => void;
}) {
  const first = localDate(`${month}-01`);
  const title = first.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  return (
    <section className="month" aria-label={title} id={`month-${month}`}>
      <header className="month-heading">
        <h2>{title}</h2>
        <MonthMenu account={account} action={action} />
      </header>
      <div className="calendar-grid">
        {weekdays.map((name) => (
          <div className="weekday" key={name}>
            {name}
          </div>
        ))}
        {Array.from({ length: daysInMonth(month) }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          const entry = entries[date];
          const label =
            describeDate(date) +
            (entry ? `, mood ${entry.mood} of 9` : ", no entry");
          return (
            <button
              type="button"
              id={`day-${date}`}
              key={date}
              className="day"
              aria-label={label}
              title={label}
              aria-current={date === today ? "date" : undefined}
              style={{
                gridColumnStart: i === 0 ? first.getDay() + 1 : undefined,
                backgroundColor: entry && colors[entry.mood - 1],
              }}
              onClick={() => openDay(date)}
            >
              <span>{i + 1}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
