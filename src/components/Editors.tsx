import { Check, Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { errorText } from "../data/backend";
import {
  type Change,
  changesBetween,
  colors,
  describeDate,
  type Entry,
  fromMarkdown,
  isDateKey,
  type Journal,
  toMarkdown,
} from "../data/journal";
import { Modal } from "./Modal";

type EditProps = {
  close: () => void;
  save: (changes: Change[]) => Promise<void>;
};

function useSave({ save, close }: EditProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(changes: Change[]) {
    setBusy(true);
    setError("");
    try {
      if (changes.length) await save(changes);
      close();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, submit };
}

export function DayEditor({
  date,
  entry,
  ...props
}: EditProps & { date: string; entry?: Entry }) {
  const [mood, setMood] = useState(entry?.mood);
  const [notes, setNotes] = useState(entry?.notes ?? "");
  const [removing, setRemoving] = useState(false);
  const { busy, error, setError, submit } = useSave(props);
  return (
    <Modal title={describeDate(date)} close={props.close} busy={busy}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!mood) {
            setError("Choose a mood from 1 to 9.");
            return;
          }
          void submit([
            {
              date,
              before: entry ?? null,
              after: { mood, notes: notes.trim() },
            },
          ]);
        }}
      >
        <fieldset className="mood-picker" disabled={busy}>
          <legend>Mood</legend>
          <div className="swatches">
            {colors.map((color, index) => (
              <label
                key={color}
                className="swatch"
                style={{ backgroundColor: color }}
              >
                <input
                  type="radio"
                  name="mood"
                  value={index + 1}
                  aria-label={`Mood ${index + 1}`}
                  checked={mood === index + 1}
                  onChange={() => {
                    setMood(index + 1);
                    setError("");
                  }}
                />
                <span>{index + 1}</span>
                {mood === index + 1 && <Check size={13} aria-hidden="true" />}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="entry-notes">Notes</label>
          <textarea
            id="entry-notes"
            rows={7}
            value={notes}
            placeholder="Add a note…"
            onChange={(event) => setNotes(event.target.value)}
            disabled={busy}
          />
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          {entry && (
            <button
              type="button"
              className="text-button danger"
              disabled={busy}
              onClick={() =>
                removing
                  ? void submit([{ date, before: entry, after: null }])
                  : setRemoving(true)
              }
            >
              {removing ? "Confirm delete" : "Delete entry"}
            </button>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Saving…" : "Save entry"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function MarkdownEditor({
  entries,
  ...props
}: EditProps & { entries: Journal }) {
  const [draft, setDraft] = useState(() => toMarkdown(entries));
  const [confirmRemove, setConfirmRemove] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const { busy, error, setError, submit } = useSave(props);
  function update(text: string) {
    setDraft(text);
    setConfirmRemove(0);
    setError("");
  }
  async function importFile(file: File) {
    try {
      const imported = fromMarkdown(await file.text());
      if (!Object.keys(imported).length)
        throw Error("This file has no mood entries.");
      update(toMarkdown({ ...fromMarkdown(draft), ...imported }));
    } catch (cause) {
      setError(errorText(cause));
    }
  }
  function download() {
    const link = document.createElement("a");
    const url = URL.createObjectURL(
      new Blob([draft], { type: "text/markdown;charset=utf-8" }),
    );
    link.href = url;
    link.download = "Felt.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function apply() {
    try {
      const changes = changesBetween(entries, fromMarkdown(draft));
      const removed = changes.filter((change) => !change.after).length;
      if (removed && removed !== confirmRemove) {
        setConfirmRemove(removed);
        return;
      }
      void submit(changes);
    } catch (cause) {
      setError(errorText(cause));
    }
  }
  return (
    <Modal title="Edit as Markdown" close={props.close} busy={busy} wide>
      <p className="help">
        Edit your journal in the Obsidian mood-tracker format. Import merges
        entries by date. Save to apply your changes.
      </p>
      <div className="file-actions">
        <button
          type="button"
          className="secondary"
          onClick={() => fileInput.current?.click()}
          disabled={busy}
        >
          <Upload size={15} />
          Import file
        </button>
        <input
          ref={fileInput}
          hidden
          type="file"
          accept=".md,.markdown,.txt,text/markdown,text/plain"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importFile(file);
          }}
        />
        <button type="button" className="secondary" onClick={download}>
          <Download size={15} />
          Download
        </button>
      </div>
      <textarea
        className="markdown"
        aria-label="Journal Markdown"
        value={draft}
        onChange={(event) => update(event.target.value)}
        disabled={busy}
        spellCheck={false}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button
          type="button"
          className="primary"
          onClick={apply}
          disabled={busy}
        >
          {busy
            ? "Saving…"
            : confirmRemove
              ? "Remove " +
                confirmRemove +
                (confirmRemove === 1 ? " entry" : " entries") +
                " and save"
              : "Save changes"}
        </button>
      </div>
    </Modal>
  );
}

export function DatePicker({
  today,
  close,
  pick,
}: {
  today: string;
  close: () => void;
  pick: (date: string) => void;
}) {
  const [date, setDate] = useState(today);
  return (
    <Modal title="Go to date" close={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isDateKey(date)) pick(date);
        }}
      >
        <label className="field">
          Date
          <input
            type="date"
            value={date}
            min="0001-01-01"
            max="9999-12-31"
            required
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <div className="dialog-actions">
          <button type="submit" className="primary">
            Open day
          </button>
        </div>
      </form>
    </Modal>
  );
}
