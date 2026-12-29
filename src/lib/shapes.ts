/**
 * The shapes of the structured answers of Note62, interface version 1. This is the only file that knows them.
 *
 * The app may add fields and values, so unknown fields are left out and `state`, `group` and `priority` stay plain
 * strings. A field that is missing or has another type is an error: nothing is guessed.
 */
import { isObject, unknownShape } from "./client.ts";

export interface Page<Item> {
  items: Item[];
  nextCursor?: string;
}

/** A page whose items are relative to a day, `YYYY-MM-DD`. */
export interface DayPage<Item> extends Page<Item> {
  today: string;
}

interface Linked {
  /** The path in the vault. */
  path: string;
  /** The `note62://open` link. A note without a stable ID has none. */
  link?: string;
}

export interface SearchHit extends Linked {
  title: string;
  /** The text around the match, with the match in `**bold**`. */
  snippet: string;
  modified?: string;
  line?: number;
  attachment?: string;
}

export interface NamedNote extends Linked {
  title: string;
  /** The file name without `.md`, which the app shows. */
  name: string;
  modified?: string;
  /** On favorites only: `note`, or `file` for a file that is not a note. */
  kind?: string;
}

export interface Task extends Linked {
  id: string;
  noteTitle?: string;
  line: number;
  /** `open`, `in-progress`, `done`, `cancelled` or `postponed`. */
  state: string;
  text: string;
  group: string;
  tags: string[];
  /** `YYYY-MM-DD` or `YYYY-MM-DD HH:MM`. */
  due?: string;
  /** `low`, `medium` or `high`. */
  priority?: string;
  done?: string;
}

export interface Habit extends Linked {
  name: string;
  goal: string;
  /** `done`, `done-today`, `open`, `urgent`, `missed` or `unreadable-goal`. */
  state: string;
  checkedToday: boolean;
  plannedToday: boolean;
  progress?: { done: number; target: number };
  hint?: string;
}

/** The tasks of the day `today`, `YYYY-MM-DD`. */
export interface TaskCounts {
  today: string;
  /** Without the overdue ones. */
  dueToday: number;
  overdue: number;
  doneToday: number;
}

/** The daily note of today. */
export interface DailyNote extends Linked {
  exists: boolean;
  /** Only when the note was to be created and did not exist, see `WriteResult`. */
  outcome?: string;
}

/** The text of a note, or the part of it that fits. */
export interface NoteText extends Linked {
  title: string;
  version: string;
  totalLines: number;
  startLine: number;
  endLine: number;
  text: string;
  truncated: boolean;
  /** Where to read on when `truncated`. */
  nextStartLine?: number;
  nextStartCharacter?: number;
}

export interface Journal {
  id: string;
  name: string;
  /** `open`, `closed` (not to be read by programs) or `locked` (encrypted). */
  state: string;
}

export interface WriteResult {
  /** `applied`, `unchanged` or `proposed`: only the first two mean that the vault has the change. */
  outcome: string;
}

export const readJournals = (value: unknown): Page<Journal> =>
  readPage(new Fields(value, ""), (item) => ({
    id: item.string("id"),
    name: item.string("name"),
    state: item.string("state"),
  }));
export const readSearch = (value: unknown): Page<SearchHit> => readPage(new Fields(value, ""), readHit);
export const readRecentNotes = (value: unknown): Page<NamedNote> => readPage(new Fields(value, ""), readNamedNote);
export const readFavorites = readRecentNotes;
export const readTasks = (value: unknown): DayPage<Task> => readDayPage(value, readTask);
export const readHabits = (value: unknown): DayPage<Habit> => readDayPage(value, readHabit);

export function readTaskCounts(value: unknown): TaskCounts {
  const counts = new Fields(value, "");
  return {
    today: counts.string("today"),
    dueToday: counts.number("dueToday"),
    overdue: counts.number("overdue"),
    doneToday: counts.number("doneToday"),
  };
}

export function readDailyNote(value: unknown): DailyNote {
  const note = new Fields(value, "");
  return { ...readLinked(note), exists: note.boolean("exists"), ...note.optional("outcome", "string") };
}

export function readNoteText(value: unknown): NoteText {
  const note = new Fields(value, "");
  return {
    ...readLinked(note),
    title: note.string("title"),
    version: note.string("version"),
    totalLines: note.number("totalLines"),
    startLine: note.number("startLine"),
    endLine: note.number("endLine"),
    text: note.string("text"),
    truncated: note.boolean("truncated"),
    ...note.optional("nextStartLine", "number"),
    ...note.optional("nextStartCharacter", "number"),
  };
}

export function readWriteResult(value: unknown): WriteResult {
  return { outcome: new Fields(value, "").string("outcome") };
}

const readHit = (item: Fields): SearchHit => ({
  ...readLinked(item),
  title: item.string("title"),
  snippet: item.string("snippet"),
  ...item.optional("modified", "string"),
  ...item.optional("line", "number"),
  ...item.optional("attachment", "string"),
});

const readNamedNote = (item: Fields): NamedNote => ({
  ...readLinked(item),
  title: item.string("title"),
  name: item.string("name"),
  ...item.optional("modified", "string"),
  ...item.optional("kind", "string"),
});

const readTask = (item: Fields): Task => ({
  ...readLinked(item),
  id: item.string("id"),
  line: item.number("line"),
  state: item.string("state"),
  text: item.string("text"),
  group: item.string("group"),
  tags: item.strings("tags"),
  ...item.optional("noteTitle", "string"),
  ...item.optional("due", "string"),
  ...item.optional("priority", "string"),
  ...item.optional("done", "string"),
});

function readHabit(item: Fields): Habit {
  const progress = item.object("progress");
  return {
    ...readLinked(item),
    name: item.string("name"),
    goal: item.string("goal"),
    state: item.string("state"),
    checkedToday: item.boolean("checkedToday"),
    plannedToday: item.boolean("plannedToday"),
    ...(progress && { progress: { done: progress.number("done"), target: progress.number("target") } }),
    ...item.optional("hint", "string"),
  };
}

function readLinked(item: Fields): Linked {
  const { link } = item.optional("link", "string");
  // The link is opened by the system, so it must not lead anywhere but to a note.
  if (link !== undefined && !link.startsWith("note62://open?")) throw unknownShape(item.at("link"));
  return { path: item.string("path"), ...(link !== undefined && { link }) };
}

function readPage<Item>(page: Fields, readItem: (item: Fields) => Item): Page<Item> {
  const items = page.array("items").map((item, index) => readItem(new Fields(item, `items[${index}]`)));
  return { items, ...page.optional("nextCursor", "string") };
}

function readDayPage<Item>(value: unknown, readItem: (item: Fields) => Item): DayPage<Item> {
  const page = new Fields(value, "");
  return { ...readPage(page, readItem), today: page.string("today") };
}

interface Types {
  string: string;
  number: number;
  boolean: boolean;
}

/** The fields of one object. An error names the place of the field, never its value. */
class Fields {
  private readonly values: Record<string, unknown>;
  private readonly place: string;

  constructor(value: unknown, place: string) {
    if (!isObject(value)) throw unknownShape(place || "structuredContent");
    this.values = value;
    this.place = place;
  }

  at(key: string): string {
    return this.place ? `${this.place}.${key}` : key;
  }

  string(key: string): string {
    return this.required(key, "string");
  }

  number(key: string): number {
    return this.required(key, "number");
  }

  boolean(key: string): boolean {
    return this.required(key, "boolean");
  }

  array(key: string): unknown[] {
    const value = this.values[key];
    if (!Array.isArray(value)) throw unknownShape(this.at(key));
    return value;
  }

  strings(key: string): string[] {
    return this.array(key).map((value) => {
      if (typeof value !== "string") throw unknownShape(this.at(key));
      return value;
    });
  }

  object(key: string): Fields | undefined {
    const value = this.values[key];
    return value === undefined ? undefined : new Fields(value, this.at(key));
  }

  /** The field as an object to spread: empty when the answer does not have it. */
  optional<Key extends string, Type extends keyof Types>(key: Key, type: Type): { [K in Key]?: Types[Type] } {
    if (this.values[key] === undefined) return {};
    return { [key]: this.required(key, type) } as { [K in Key]?: Types[Type] };
  }

  private required<Type extends keyof Types>(key: string, type: Type): Types[Type] {
    const value = this.values[key];
    if (typeof value !== type) throw unknownShape(this.at(key));
    return value as Types[Type];
  }
}
