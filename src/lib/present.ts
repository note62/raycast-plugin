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
