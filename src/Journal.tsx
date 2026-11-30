import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type MenuAction, Month } from "./components/Calendar";
import { DatePicker, DayEditor, MarkdownEditor } from "./components/Editors";
import {
  type AccountIdentity,
  backend,
  errorText,
  loadEntries,
  saveEntries,
} from "./data/backend";
import {
  applyChanges,
  type Change,
  dateKey,
  type Journal as Entries,
  type Entry,
  recentMonths,
} from "./data/journal";

type Editor =
  | { kind: "day"; date: string; entry?: Entry }
  | { kind: "markdown"; entries: Entries }
  | { kind: "date" };

export default function Journal({ user }: { user: AccountIdentity }) {
  const [today, setToday] = useState(() => dateKey(new Date()));
  const [entries, setEntries] = useState<Entries | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [extraMonth, setExtraMonth] = useState("");
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const request = useRef(0);
  const didScroll = useRef(false);
  const jumpTarget = useRef("");
  const owner = user.id;

  const refresh = useCallback(async () => {
    const ticket = ++request.current;
    try {
      const next = await loadEntries(owner);
      if (ticket === request.current) {
        setEntries(next);
        setLoadError("");
      }
    } catch (cause) {
      if (ticket === request.current) setLoadError(errorText(cause));
    }
  }, [owner]);

  useEffect(() => {
    void refresh();
    const onFocus = () => {
      setToday(dateKey(new Date()));
      void refresh();
    };
    const tick = window.setInterval(
      () => setToday(dateKey(new Date())),
      60_000,
    );
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    return () => {
      ++request.current;
      window.clearInterval(tick);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
    };
  }, [refresh]);

  const currentMonth = today.slice(0, 7);
  useLayoutEffect(() => {
    if (!entries) return;
    if (editor?.kind === "day" && editor.date === jumpTarget.current) {
      document
        .getElementById(`day-${jumpTarget.current}`)
        ?.scrollIntoView({ block: "center" });
      jumpTarget.current = "";
    } else if (!didScroll.current) {
      document
        .getElementById(`month-${currentMonth}`)
        ?.scrollIntoView({ block: "start" });
      didScroll.current = true;
    }
  }, [entries, currentMonth, editor]);

  async function save(changes: Change[]) {
    try {
      await saveEntries(owner, changes);
    } catch (cause) {
      void refresh();
      throw cause;
    }
    ++request.current;
    setEntries((previous) => applyChanges(previous ?? {}, changes));
  }

  function openDay(date: string) {
    setEditor({ kind: "day", date, entry: entries?.[date] });
  }

  function jump(date: string) {
    jumpTarget.current = date;
    setExtraMonth(date.slice(0, 7));
    openDay(date);
  }

  async function accountAction() {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      if (backend) {
        const { error } = await backend.auth.signOut({ scope: "local" });
        if (error) throw error;
      }
    } catch (cause) {
      setMessage(errorText(cause));
    } finally {
      setAuthBusy(false);
    }
  }

  function menuAction(action: MenuAction) {
    switch (action) {
      case "date":
        setEditor({ kind: "date" });
        break;
      case "today":
        jump(today);
        break;
      case "markdown":
        if (entries) setEditor({ kind: "markdown", entries });
        break;
      case "account":
        void accountAction();
        break;
    }
  }

  const months = new Set([
    ...recentMonths(today),
    ...Object.keys(entries ?? {}).map((date) => date.slice(0, 7)),
  ]);
  if (extraMonth) months.add(extraMonth);
  return (
    <main className="journal">
      <h1 className="sr-only">Felt mood calendar</h1>
      {loadError && (
        <div className="status" role="alert">
          <span>Couldn’t load your journal. {loadError}</span>
          <button
            type="button"
            className="secondary"
            onClick={() => void refresh()}
          >
            Retry
          </button>
          <button
            type="button"
            className="text-button"
            onClick={() => void accountAction()}
          >
            Sign out
          </button>
        </div>
      )}
      {!entries && !loadError && (
        <p className="help" role="status">
          Loading your calendar…
        </p>
      )}
      {entries &&
        [...months]
          .sort((a, b) => b.localeCompare(a))
          .map((month) => (
            <Month
              key={month}
              month={month}
              entries={entries}
              today={today}
              account={user.email || "My account"}
              openDay={openDay}
              action={menuAction}
            />
          ))}
      {editor?.kind === "day" && (
        <DayEditor
          key={editor.date}
          date={editor.date}
          entry={editor.entry}
          close={() => setEditor(null)}
          save={save}
        />
      )}
      {editor?.kind === "markdown" && (
        <MarkdownEditor
          entries={editor.entries}
          close={() => setEditor(null)}
          save={save}
        />
      )}
      {editor?.kind === "date" && (
        <DatePicker today={today} pick={jump} close={() => setEditor(null)} />
      )}
      {message && (
        <div className="notice" role="alert">
          <span>{message}</span>
          <button
            type="button"
            className="text-button"
            onClick={() => setMessage("")}
          >
            Dismiss
          </button>
        </div>
      )}
    </main>
  );
}
