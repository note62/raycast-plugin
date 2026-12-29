import assert from "node:assert/strict";
import { test } from "node:test";
import type { Call } from "../src/lib/client.ts";
import { readAllPages } from "../src/lib/pages.ts";
import { readHabits } from "../src/lib/shapes.ts";

const habit = (name: string) => ({
  path: `Habits/${name}.md`,
  name,
  goal: "every day",
  state: "open",
  checkedToday: false,
  plannedToday: true,
});

test("reads the items of every page in order", async () => {
  const pages: Record<string, object> = {
    first: { today: "2026-01-02", items: [habit("a")], nextCursor: "o1" },
    o1: { today: "2026-01-02", items: [habit("b")], nextCursor: "o2" },
    o2: { today: "2026-01-02", items: [habit("c")] },
  };
  const asked: unknown[] = [];
  const call: Call = async (tool, args, read) => {
    asked.push([tool, args]);
    return read(pages[String(args.cursor ?? "first")]);
  };
  const items = await readAllPages(call, "list_habits", readHabits);
  assert.deepEqual(
    items.map(({ name }) => name),
    ["a", "b", "c"],
  );
  assert.deepEqual(asked, [
    ["list_habits", { limit: 100 }],
    ["list_habits", { limit: 100, cursor: "o1" }],
    ["list_habits", { limit: 100, cursor: "o2" }],
  ]);
});

test("a cursor that never ends does not run for ever", async () => {
  let calls = 0;
  const call: Call = async (_tool, _args, read) => {
    calls += 1;
    return read({ today: "2026-01-02", items: [habit("a")], nextCursor: "o1" });
  };
  await assert.rejects(readAllPages(call, "list_habits", readHabits), { kind: "unknown-shape" });
  assert.ok(calls <= 20);
});
