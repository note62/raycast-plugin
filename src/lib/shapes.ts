/**
 * The shapes of the structured answers of Note62, interface version 1. This is the only file that knows them.
 *
 * The app may add fields and values, so unknown fields are left out and `kind` stays a plain string. A field that is
 * missing or has another type is an error: nothing is guessed.
 */
import { isObject, unknownShape } from "./client.ts";

export interface Page<Item> {
  items: Item[];
  nextCursor?: string;
}

interface Linked {
  /** The path in the vault. */
  path: string;
  /** The `note62://open` link. A note without a stable ID has none. */
  link?: string;
}

export interface NamedNote extends Linked {
  title: string;
  /** The file name without `.md`, which the app shows. */
  name: string;
  modified?: string;
  /** On favorites only: `note`, or `file` for a file that is not a note. */
  kind?: string;
}

export const readRecentNotes = (value: unknown): Page<NamedNote> => readPage(new Fields(value, ""), readNamedNote);
export const readFavorites = readRecentNotes;

const readNamedNote = (item: Fields): NamedNote => ({
  ...readLinked(item),
  title: item.string("title"),
  name: item.string("name"),
  ...item.optional("modified", "string"),
  ...item.optional("kind", "string"),
});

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

interface Types {
  string: string;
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

  array(key: string): unknown[] {
    const value = this.values[key];
    if (!Array.isArray(value)) throw unknownShape(this.at(key));
    return value;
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
