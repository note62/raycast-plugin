import assert from "node:assert/strict";
import { test } from "node:test";
import { folderOf, groupTitle, inSections, isOverdue, shortDue, snippetMarkdown } from "../src/lib/present.ts";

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
