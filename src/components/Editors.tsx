import { Check } from "lucide-react";
import { useState } from "react";
import { errorText } from "../data/backend";
import {
  type Change,
  colors,
  describeDate,
  type Entry,
  isDateKey,
} from "../data/journal";
import { Modal } from "./Modal";

export function DayEditor({
  date,
  entry,
  close,
  save,
}: {
  date: string;
  entry?: Entry;
  close: () => void;
  save: (changes: Change[]) => Promise<void>;
}) {
  const [mood, setMood] = useState(entry?.mood);
  const [notes, setNotes] = useState(entry?.notes ?? "");
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(after: Entry | null) {
    setBusy(true);
    setError("");
    try {
      await save([{ date, before: entry ?? null, after }]);
      close();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={describeDate(date)} close={close} busy={busy}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!mood) {
            setError("Choose a mood from 1 to 9.");
            return;
          }
          void submit({ mood, notes: notes.trim() });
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
              onClick={() => (removing ? void submit(null) : setRemoving(true))}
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
