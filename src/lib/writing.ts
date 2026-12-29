import { Note62Error, type Call } from "./client.ts";
import { readDailyNote, readTaskCounts, readWriteResult, type DailyNote, type Task } from "./shapes.ts";

/** `get_daily_note` also sends the text of the note. Nothing here needs it, so only one character is asked for. */
export const DAILY_NOTE_ARGUMENTS = { max_characters: 1 };

/** `saved`: the vault has the change. `waiting`: it is only a proposal that the person has to approve in Note62. */
export type Saved = "saved" | "waiting";

export const WAITING_MESSAGE = "The change waits for your approval in Note62. It is not saved yet.";

/** A call can succeed without a change in the vault, which must not look like success. */
function savedAs(outcome: string): Saved {
  if (outcome === "applied" || outcome === "unchanged") return "saved";
  if (outcome === "proposed") return "waiting";
  throw new Note62Error("refused", "Note62 did not save the change.");
}

/**
 * One write is one call. It is never repeated by itself: when there is no answer, the change may be saved already, and
 * a second call would write it twice.
 */
async function write(call: Call, tool: string, args: Record<string, unknown>): Promise<Saved> {
  const { outcome } = await call(tool, args, readWriteResult);
  return savedAs(outcome);
}

/** Checks today of a habit. The day is left to Note62, so an old card cannot check yesterday. */
export const checkHabit = (call: Call, path: string) => write(call, "log_habit", { path });

export const uncheckHabit = (call: Call, path: string) => write(call, "unlog_habit", { path });

/** The text goes along, so that another task that moved to the same place is never changed. */
type Named = Pick<Task, "id" | "text">;

export const completeTask = (call: Call, { id, text }: Named) =>
  write(call, "complete_task", { id, expected_text: text });

/**
 * The day is asked for right before the write: a list that stayed open over midnight still has yesterday. A time of the
 * task stays.
 */
export async function moveToTomorrow(call: Call, { id, text, due }: Named & Pick<Task, "due">) {
  const { today } = await call("count_tasks", {}, readTaskCounts);
  const time = due?.slice(11);
  const day = dayAfter(today);
  return write(call, "update_task", { id, expected_text: text, due: time ? `${day} ${time}` : day });
}

export interface NewTask {
  text: string;
  /** `YYYY-MM-DD`. */
  due?: string;
  priority?: string;
  tags?: string;
}

export function addTask(call: Call, { text, due, priority, tags }: NewTask) {
  const list = parseTags(tags ?? "");
  return write(call, "add_task", {
    text: text.trim(),
    ...(due && { due }),
    ...(priority && { priority }),
    ...(list.length > 0 && { tags: list }),
  });
}

/** A note in the Inbox; Note62 chooses its place and its file name. */
export const createNote = (call: Call, title: string, content: string) =>
  write(call, "create_note", { title: title.trim(), content });

export const capture = (call: Call, text: string) => write(call, "capture", { text });

export interface NewJournalEntry {
  /** The `id` from the list of journals. */
  journal: string;
  text: string;
  /** `YYYY-MM-DD`; today of Note62 when left out. */
  date?: string;
}

/** A new entry; an entry that is there is never changed. */
export const addJournalEntry = (call: Call, { journal, text, date }: NewJournalEntry) =>
  write(call, "add_journal_entry", { journal, text, ...(date && { date }) });

/** Whether a form still holds what was sent, so that nothing typed meanwhile is cleared. */
export function sameValues<Values extends object>(sent: Values, now: Values): boolean {
  const comparable = (value: unknown) => (value instanceof Date ? value.getTime() : value);
  return Object.keys({ ...sent, ...now }).every(
    (key) => comparable(sent[key as keyof Values]) === comparable(now[key as keyof Values]),
  );
}

/** `#home, work` and `home work` are the same two tags. */
export function parseTags(text: string): string[] {
  return text
    .split(/[\s,]+/)
    .map((tag) => tag.replace(/^#+/, ""))
    .filter(Boolean);
}

export function dayAfter(day: string): string {
  const date = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Note62Error("unknown-shape", "Note62 sent a day that cannot be read.");
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

/** The day of a date picker, in the time zone of the Mac. */
export function localDay(date: Date): string {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/**
 * The note of today: found, or made when it does not exist. Reading comes first, so that an existing note opens also
 * when writing is off in Note62.
 */
export async function openDailyNote(call: Call): Promise<{ saved: Saved; note: DailyNote }> {
  const found = await call("get_daily_note", DAILY_NOTE_ARGUMENTS, readDailyNote);
  if (found.exists) return { saved: "saved", note: found };
  const note = await call("get_daily_note", { ...DAILY_NOTE_ARGUMENTS, create: true }, readDailyNote);
  return { saved: note.exists ? "saved" : savedAs(note.outcome ?? ""), note };
}

/** Why a write failed, for a toast. */
export function writeFailureMessage(error: unknown): string {
  if (!(error instanceof Note62Error)) return "The change could not be saved.";
  switch (error.kind) {
    // Note62 does not offer the tools that write while writing is off.
    case "unsupported-version":
      return "Allow writing in the settings of Note62, under Agent, or update Note62.";
    // The request may have arrived.
    case "timeout":
    case "unknown-shape":
      return "No clear answer from Note62. Check whether the change was saved before you try again.";
    default:
      return error.message;
  }
}
