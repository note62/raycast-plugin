import assert from "node:assert/strict";
import { test } from "node:test";
import { Note62Error } from "../src/lib/client.ts";
import {
  dailyNoteCard,
  folderOf,
  groupTitle,
  habitGauge,
  inSections,
  isOverdue,
  openHabitsFirst,
  shortDue,
  snippetMarkdown,
} from "../src/lib/present.ts";
import type { Habit } from "../src/lib/shapes.ts";

test("a snippet keeps the marks of the match and nothing else of Markdown", () => {
  assert.equal(snippetMarkdown("a **loaf** of bread"), "a **loaf** of bread");
  assert.equal(
    snippetMarkdown("![x](https://example.com/x.png)"),
    "\\!\\[x\\]\\(https\\:\\/\\/example\\.com\\/x\\.png\\)",
  );
  assert.equal(snippetMarkdown("<img src=x> `code` # h"), "\\<img src\\=x\\> \\`code\\` \\# h");
  assert.equal(snippetMarkdown("one\ntwo"), "one  \ntwo");
});

test("the folder of a note is its path without the file name", () => {
  assert.equal(folderOf("Samples/Food/Bread.md"), "Samples/Food");
  assert.equal(folderOf("Bread.md"), "");
});

test("the groups of tasks have names for a person", () => {
  assert.equal(groupTitle("overdue"), "Overdue");
  assert.equal(groupTitle("priority-3"), "High Priority");
  assert.equal(groupTitle("all"), "Tasks");
  assert.equal(groupTitle("2026-01-02"), "2026-01-02");
});

test("sections keep the order of the tasks, also over pages", () => {
  const tasks = ["overdue", "overdue", "today", "overdue"].map((group, id) => ({ group, id }));
  assert.deepEqual(
    inSections(tasks).map(([group, items]) => [group, items.map((item) => item.id)]),
    [
      ["overdue", [0, 1, 3]],
      ["today", [2]],
    ],
  );
});

test("only an open task before today is overdue", () => {
  assert.ok(isOverdue({ due: "2026-01-01 23:00", state: "open" }, "2026-01-02"));
  assert.ok(!isOverdue({ due: "2026-01-02 01:00", state: "open" }, "2026-01-02"));
  assert.ok(!isOverdue({ due: "2026-01-01", state: "done" }, "2026-01-02"));
  assert.ok(!isOverdue({ state: "open" }, "2026-01-02"));
});

test("a card shows the time of today and the day of another day", () => {
  assert.equal(shortDue("2026-01-02 08:30", "2026-01-02", "en-US"), "08:30");
  assert.equal(shortDue("2026-01-02", "2026-01-02", "en-US"), undefined);
  assert.equal(shortDue("2026-01-01 23:00", "2026-01-02", "en-US"), "Jan 1");
  assert.equal(shortDue(undefined, "2026-01-02", "en-US"), undefined);
  assert.equal(shortDue("someday", "2026-01-02", "en-US"), "someday");
});

const habit = (name: string, more: Partial<Habit> = {}): Habit => ({
  path: `Habits/${name}.md`,
  name,
  goal: "every day",
  state: "open",
  checkedToday: false,
  plannedToday: true,
  ...more,
});

test("the habits that wait for today come first and keep the order of the app", () => {
  const habits = [
    habit("a", { checkedToday: true, state: "done-today" }),
    habit("b", { plannedToday: false }),
    habit("c"),
    habit("d", { state: "done" }),
    habit("e", { state: "urgent" }),
  ];
  assert.equal(
    openHabitsFirst(habits)
      .map(({ name }) => name)
      .join(""),
    "cebad",
  );
});

test("a ring says in text what its color says", () => {
  assert.deepEqual(habitGauge(habit("a")), { fraction: 0, value: "Open" });
  assert.deepEqual(habitGauge(habit("a", { checkedToday: true })), { fraction: 1, value: "Done" });
  assert.deepEqual(habitGauge(habit("a", { progress: { done: 1, target: 4 } })), { fraction: 0.25, value: "1/4" });
  const over = habit("a", { progress: { done: 3, target: 2 }, checkedToday: true });
  assert.deepEqual(habitGauge(over), { fraction: 1, value: "3/2 ✓" });
  assert.equal(habitGauge(habit("a", { progress: { done: 0, target: 0 } })).fraction, 0);
});

test("the card of the daily note says its state", () => {
  const note = { path: "Journal/2026-01-02.md", exists: true };
  const link = "note62://open?vault=v&note=n";
  assert.deepEqual(dailyNoteCard({ ...note, link }), { title: "2026-01-02", subtitle: "Press Enter to open it" });
  assert.deepEqual(dailyNoteCard(note), { title: "2026-01-02", subtitle: "The daily note exists" });
  assert.equal(dailyNoteCard({ ...note, exists: false }).title, "No daily note yet");
  const refused = dailyNoteCard(undefined, new Note62Error("refused", "Locked: Journal/Secret.md"));
  assert.equal(refused.title, "No daily note available");
  assert.doesNotMatch(JSON.stringify(refused), /Secret/);
  assert.equal(dailyNoteCard(undefined, new Note62Error("not-running", "x")).title, "Note62 is not running");
});
