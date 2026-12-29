import assert from "node:assert/strict";
import { test } from "node:test";
import { callTool, Note62Error } from "../src/lib/client.ts";
import {
  readDailyNote,
  readFavorites,
  readHabits,
  readRecentNotes,
  readSearch,
  readTaskCounts,
  readTasks,
} from "../src/lib/shapes.ts";
import { TOKEN, toolResult, withServer } from "./server.ts";

const link = "note62://open?vault=00000000-0000-4000-8000-000000000001&note=sample-1";
const note = { path: "Samples/Bread.md", title: "Bread", name: "Bread" };

const task = {
  id: "t1",
  path: note.path,
  line: 3,
  state: "open",
  text: "Buy flour",
  group: "overdue",
  tags: ["shop"],
};
const habit = {
  path: "Habits/Stretch.md",
  name: "Stretch",
  goal: "daily",
  state: "open",
  checkedToday: false,
  plannedToday: true,
};

const isUnknownShape = (error: unknown) => error instanceof Note62Error && error.kind === "unknown-shape";

test("reads recent notes and favorites", () => {
  const full = { ...note, modified: "2026-01-02T03:04:05Z", link };
  assert.deepEqual(readRecentNotes({ items: [note, full] }), { items: [note, full] });
  const file = { path: "Samples/Plan.csv", title: "Plan", name: "Plan", kind: "file" };
  assert.deepEqual(readFavorites({ items: [file], nextCursor: "o20" }), { items: [file], nextCursor: "o20" });
});

test("reads search results", () => {
  const hit = { path: note.path, title: "Bread", snippet: "a **loaf** of" };
  const full = { ...hit, modified: "2026-01-02T03:04:05Z", line: 4, attachment: "Samples/scan.pdf", link };
  assert.deepEqual(readSearch({ items: [hit, full] }), { items: [hit, full] });
  assert.throws(() => readSearch({ items: [{ ...hit, snippet: undefined }] }), isUnknownShape);
});

test("reads tasks", () => {
  const today = "2026-01-02";
  const full = {
    ...task,
    noteTitle: "Bread",
    state: "new-state",
    due: "2026-01-02 08:30",
    priority: "high",
    done: "2026-01-03",
    link,
  };
  assert.deepEqual(readTasks({ today, items: [task, full] }), { today, items: [task, full] });
  assert.throws(() => readTasks({ items: [] }), isUnknownShape);
  assert.throws(() => readTasks({ today, items: [{ ...task, line: "3" }] }), isUnknownShape);
  assert.throws(() => readTasks({ today, items: [{ ...task, tags: [1] }] }), isUnknownShape);
});

test("reads the counts of the day", () => {
  const counts = { today: "2026-01-02", dueToday: 2, overdue: 1, doneToday: 0 };
  assert.deepEqual(readTaskCounts({ ...counts, extra: 1 }), counts);
  assert.throws(() => readTaskCounts({ ...counts, overdue: undefined }), isUnknownShape);
});

test("reads the daily note without its text", () => {
  const daily = { path: "Journal/2026-01-02.md", exists: false };
  assert.deepEqual(readDailyNote({ ...daily, content: "#", version: "1" }), daily);
  assert.deepEqual(readDailyNote({ ...daily, outcome: "proposed", link }), { ...daily, outcome: "proposed", link });
  assert.throws(() => readDailyNote({ path: daily.path }), isUnknownShape);
});

test("reads habits", () => {
  const today = "2026-01-02";
  const full = { ...habit, progress: { done: 1, target: 3 }, hint: "Write a goal", link };
  assert.deepEqual(readHabits({ today, items: [habit, full] }).items, [habit, full]);
  assert.throws(() => readHabits({ today, items: [{ ...habit, progress: 1 }] }), isUnknownShape);
  assert.throws(() => readHabits({ today, items: [{ ...habit, checkedToday: "no" }] }), isUnknownShape);
});

test("ignores fields and values it does not know", () => {
  const item = { ...note, kind: "new-kind" };
  assert.deepEqual(readFavorites({ items: [{ ...item, extra: 1 }], more: true }), { items: [item] });
});

test("refuses a missing field, a wrong type and a wrong page", () => {
  for (const wrong of [[], {}, { items: {} }, { items: [null] }, { items: [], nextCursor: 1 }]) {
    assert.throws(() => readRecentNotes(wrong), isUnknownShape);
  }
  assert.throws(() => readRecentNotes({ items: [{ ...note, name: undefined }] }), isUnknownShape);
  assert.throws(() => readRecentNotes({ items: [{ ...note, modified: 5 }] }), isUnknownShape);
});

test("takes only links that open a note in Note62", () => {
  for (const wrong of ["https://example.com", "file:///tmp/x", "note62://scan", "note62://open", 1]) {
    assert.throws(() => readRecentNotes({ items: [{ ...note, link: wrong }] }), isUnknownShape);
  }
});

test("the error names the field and never the content", () => {
  assert.throws(
    () => readRecentNotes({ items: [{ ...note, title: 5 }] }),
    (error) => /items\[0\]\.title/.test(String(error)) && !String(error).includes("Bread"),
  );
});

test("a shape is read from the answer of the server", async () => {
  await withServer(toolResult({ items: [note] }), async (port) => {
    const page = await callTool({ port: String(port), token: TOKEN }, "list_recent_notes", {}, readRecentNotes);
    assert.equal(page.items[0].name, "Bread");
  });
  await withServer(toolResult({ items: [{}] }), async (port) => {
    const connection = { port: String(port), token: TOKEN };
    await assert.rejects(callTool(connection, "list_favorites", {}, readFavorites), isUnknownShape);
  });
});
