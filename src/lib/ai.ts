/**
 * What the AI tools do. The answers go to the model, so a change that only waits for approval and a failed write say
 * in words what the model must not claim or repeat.
 */
import type { Call } from "./client.ts";
import { JOURNALS_HINT } from "./failures.ts";
import { readAllPages } from "./pages.ts";
import { readHabits, readJournals, readNoteText, readSearch, readTasks } from "./shapes.ts";
import * as writing from "./writing.ts";

const SEARCH_LIMIT = 20;
const TASK_LIMIT = 50;

export const searchNotes = (call: Call, { query, cursor }: { query: string; cursor?: string }) =>
  call("search_notes", { query, limit: SEARCH_LIMIT, ...(cursor && { cursor }) }, readSearch);

export interface ReadNote {
  path: string;
  startLine?: number;
  startCharacter?: number;
}

export const readNote = (call: Call, { path, startLine, startCharacter }: ReadNote) =>
  call(
    "read_note",
    { path, ...(startLine && { start_line: startLine }), ...(startCharacter && { start_character: startCharacter }) },
    readNoteText,
  );

export const listTasks = (call: Call, { view, cursor }: { view?: string; cursor?: string }) =>
  call("list_tasks", { view: view || "today", limit: TASK_LIMIT, ...(cursor && { cursor }) }, readTasks);

export const listHabits = (call: Call) => readAllPages(call, "list_habits", readHabits);

const readAllJournals = (call: Call) => readAllPages(call, "list_journals", readJournals);

export async function listJournals(call: Call) {
  const journals = await readAllJournals(call);
  // A client without the permission gets only the open ones, or none.
  const mayMiss = journals.every(({ state }) => state === "open");
  return { journals, ...(mayMiss && { hint: JOURNALS_HINT }) };
}

export const addJournalEntry = (call: Call, entry: writing.NewJournalEntry) =>
  report(() => writing.addJournalEntry(call, entry));

/** The journal is shown by its name: the id says nothing to the person. */
export async function journalEntryInfo(call: Call, { journal, text, date }: writing.NewJournalEntry) {
  const found = (await readAllJournals(call)).find((item) => item.id === journal);
  if (!found) throw new Error(`Journal not found. ${JOURNALS_HINT}`);
  return [
    { name: "Journal", value: found.name },
    { name: "Day", value: date || "Today" },
    { name: "Entry", value: text },
  ];
}

export const addNote = (call: Call, { title, content }: { title: string; content: string }) =>
  report(() => writing.createNote(call, title, content));

export const addTask = (call: Call, task: writing.NewTask) => report(() => writing.addTask(call, task));

export const completeTask = (call: Call, task: { id: string; text: string }) =>
  report(() => writing.completeTask(call, task));

export const addNoteInfo = ({ title, content }: { title: string; content: string }) => [
  { name: "Title", value: title },
  { name: "Text", value: content },
];

export const addTaskInfo = ({ text, due, priority, tags }: writing.NewTask) => [
  { name: "Task", value: text },
  { name: "Due", value: due },
  { name: "Priority", value: priority },
  { name: "Tags", value: writing.parseTags(tags ?? "").join(", ") || undefined },
];

async function report(write: () => Promise<writing.Saved>) {
  try {
    if ((await write()) === "saved") return { status: "saved", message: "Saved in Note62." };
    return { status: "waiting_for_approval", message: writing.WAITING_MESSAGE };
  } catch (error) {
    throw new Error(`${writing.writeFailureMessage(error)} Do not repeat the call unless the person asks for it.`, {
      cause: error,
    });
  }
}
