import { cardFailureText, failureKind } from "./failures.ts";
import type { DailyNote, Habit } from "./shapes.ts";

/**
 * The snippet as Markdown that shows only text and the `**bold**` match. The rest is escaped: an image or a link in
 * a note must not load anything from the web in the preview.
 */
export function snippetMarkdown(snippet: string): string {
  return snippet
    .split("**")
    .map((part) => part.replace(/[!-/:-@[-`{-~]/g, "\\$&"))
    .join("**")
    .replace(/\r?\n/g, "  \n");
}

export function folderOf(path: string): string {
  return path.slice(0, Math.max(0, path.lastIndexOf("/")));
}

const GROUP_TITLES: Record<string, string> = {
  overdue: "Overdue",
  today: "Today",
  all: "Tasks",
  "priority-3": "High Priority",
  "priority-2": "Medium Priority",
  "priority-1": "Low Priority",
};

/** The title of a group of tasks; a day (`YYYY-MM-DD`) and a group added later stay as they are. */
export function groupTitle(group: string): string {
  return GROUP_TITLES[group] ?? group;
}

/** The items by their group, in the order in which the groups first come. */
export function inSections<Item extends { group: string }>(items: Item[]): [group: string, items: Item[]][] {
  const sections = new Map<string, Item[]>();
  for (const item of items) {
    const section = sections.get(item.group);
    if (section) section.push(item);
    else sections.set(item.group, [item]);
  }
  return [...sections];
}

export function isOverdue(task: { due?: string; state: string }, today: string): boolean {
  if (!task.due || task.state === "done" || task.state === "cancelled") return false;
  return task.due.slice(0, 10) < today;
}

/**
 * The due time as short as a narrow card needs it: the time for today, the day for another day, nothing for a task
 * that is only due today.
 */
export function shortDue(due: string | undefined, today: string, locale?: string): string | undefined {
  if (!due) return undefined;
  const day = due.slice(0, 10);
  if (day === today) return due.slice(11) || undefined;
  const date = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return due;
  return date.toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
}

/** The habits that wait for today first, then the ones not planned for today, then the ones that are done. */
export function openHabitsFirst(habits: Habit[]): Habit[] {
  const rank = (habit: Habit) => (habit.checkedToday || habit.state === "done" ? 2 : habit.plannedToday ? 0 : 1);
  // The sort is stable, so the order of the app stays in each part.
  return habits.toSorted((a, b) => rank(a) - rank(b));
}

/** How full the ring of a habit is, and the text in the card, which says the same without the color. */
export function habitGauge({ progress, checkedToday }: Habit): { fraction: number; value: string } {
  if (!progress || progress.target <= 1) {
    return { fraction: checkedToday ? 1 : 0, value: checkedToday ? "Done" : "Open" };
  }
  const { done, target } = progress;
  return { fraction: Math.min(1, done / target), value: `${done}/${target}${checkedToday ? " ✓" : ""}` };
}

/** The text of the card of the daily note. Without a link it says only the state. */
export function dailyNoteCard(note: DailyNote | undefined, error?: Error): { title: string; subtitle?: string } {
  if (error) {
    // Note62 refuses it when daily notes are off, and when the note is locked.
    if (failureKind(error) === "refused") {
      return { title: "No daily note available", subtitle: "Daily notes are off, or the note is locked" };
    }
    const { title, hint } = cardFailureText(error);
    return { title, subtitle: hint };
  }
  if (!note) return { title: "Daily note" };
  if (!note.exists) return { title: "No daily note yet", subtitle: "Press Enter to create it" };
  const name = note.path.slice(note.path.lastIndexOf("/") + 1).replace(/\.md$/, "");
  return { title: name, subtitle: note.link ? "Press Enter to open it" : "The daily note exists" };
}
