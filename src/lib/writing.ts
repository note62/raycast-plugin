import { Note62Error } from "./client.ts";
import { readDailyNote, readWriteResult, type DailyNote } from "./shapes.ts";

/** Calls a tool of Note62; the connection is already in it. */
export type Call = <T>(tool: string, args: Record<string, unknown>, read: (value: unknown) => T) => Promise<T>;

/** `get_daily_note` also sends the text of the note. Nothing here needs it, so only one character is asked for. */
export const DAILY_NOTE_ARGUMENTS = { max_characters: 1 };

/** Checks today of a habit. The day is left to Note62, so an old card cannot check yesterday. */
export async function checkHabit(call: Call, path: string): Promise<void> {
  const { outcome } = await call("log_habit", { path }, readWriteResult);
  requireWritten(outcome);
}

/** Makes the note of today when it does not exist yet, and returns it either way. */
export async function createDailyNote(call: Call): Promise<DailyNote> {
  const note = await call("get_daily_note", { ...DAILY_NOTE_ARGUMENTS, create: true }, readDailyNote);
  if (!note.exists) requireWritten(note.outcome ?? "");
  return note;
}

/** A call can succeed without a change in the vault, which must not look like success. */
function requireWritten(outcome: string) {
  if (outcome === "applied" || outcome === "unchanged") return;
  throw new Note62Error(
    "refused",
    outcome === "proposed" ? "Note62 saved it as a proposal in the inbox." : "Note62 did not save the change.",
  );
}

/** Why a write failed, for a toast. */
export function writeFailureMessage(error: unknown): string {
  if (!(error instanceof Note62Error)) return "The change could not be saved.";
  switch (error.kind) {
    // Note62 does not offer the tools that write while writing is off.
    case "unsupported-version":
      return "Allow writing in the settings of Note62, under Agent, or update Note62.";
    case "timeout":
      return "Note62 did not answer in time. Check whether the change was saved.";
    default:
      return error.message;
  }
}
