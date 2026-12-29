import assert from "node:assert/strict";
import { test } from "node:test";
import { callTool, Note62Error, type Call } from "../src/lib/client.ts";
import {
  addTask,
  capture,
  checkHabit,
  completeTask,
  createNote,
  dayAfter,
  localDay,
  moveToTomorrow,
  openDailyNote,
  parseTags,
  sameValues,
  uncheckHabit,
  writeFailureMessage,
} from "../src/lib/writing.ts";
import { TOKEN, toolResult, withServer } from "./server.ts";

const callAt =
  (port: number): Call =>
  (tool, args, read) =>
    callTool({ port: String(port), token: TOKEN }, tool, args, read);

const counts = (today: string) => ({ today, dueToday: 0, overdue: 0, doneToday: 0 });

const link = "note62://open?vault=00000000-0000-4000-8000-000000000001&note=sample-1";

test("a click on a habit checks today and nothing else", async () => {
  await withServer(toolResult({ path: "Habits/Stretch.md", outcome: "applied" }), async (port, received) => {
    await checkHabit(callAt(port), "Habits/Stretch.md");
    assert.deepEqual(
      received.map(({ body }) => [body.params.name, body.params.arguments]),
      [["log_habit", { path: "Habits/Stretch.md" }]],
    );
  });
});

test("a day that is checked already is not a failure", async () => {
  await withServer(toolResult({ outcome: "unchanged" }), async (port) => {
    assert.equal(await checkHabit(callAt(port), "Habits/Stretch.md"), "saved");
  });
});

test("a proposal is not saved and an unknown outcome is a failure", async () => {
  await withServer(toolResult({ outcome: "proposed" }), async (port) => {
    assert.equal(await checkHabit(callAt(port), "Habits/Stretch.md"), "waiting");
  });
  await withServer(toolResult({ outcome: "new-outcome" }), async (port) => {
    await assert.rejects(checkHabit(callAt(port), "Habits/Stretch.md"), { name: "Note62Error", message: /did not/ });
  });
});

test("every write is one call with only what it needs", async () => {
  await withServer(toolResult({ outcome: "applied", ...counts("2026-12-31") }), async (port, received) => {
    const call = callAt(port);
    const task = { id: "t1", text: "Buy flour" };
    await uncheckHabit(call, "Habits/Stretch.md");
    await completeTask(call, task);
    await moveToTomorrow(call, { ...task, due: "2026-01-02 08:30" });
    await addTask(call, { text: " Buy flour ", due: "2026-01-02", priority: "", tags: "#shop, home" });
    await capture(call, "A thought");
    await createNote(call, " Bread ", "Flour");
    assert.deepEqual(
      received.map(({ body }) => [body.params.name, body.params.arguments]),
      [
        ["unlog_habit", { path: "Habits/Stretch.md" }],
        ["complete_task", { id: "t1", expected_text: "Buy flour" }],
        ["count_tasks", {}],
        ["update_task", { id: "t1", expected_text: "Buy flour", due: "2027-01-01 08:30" }],
        ["add_task", { text: "Buy flour", due: "2026-01-02", tags: ["shop", "home"] }],
        ["capture", { text: "A thought" }],
        ["create_note", { title: "Bread", content: "Flour" }],
      ],
    );
  });
});

test("a failed write is not sent again", async () => {
  await withServer({ stalls: true }, async (port, received) => {
    const call: Call = (tool, args, read) =>
      callTool({ port: String(port), token: TOKEN, timeoutMs: 100 }, tool, args, read);
    await assert.rejects(capture(call, "A thought"), { kind: "timeout" });
    assert.equal(received.length, 1);
  });
});

test("tags and days", () => {
  assert.deepEqual(parseTags("  #a, b  ##c,"), ["a", "b", "c"]);
  assert.equal(dayAfter("2028-02-28"), "2028-02-29");
  assert.throws(() => dayAfter("soon"), { name: "Note62Error" });
  assert.equal(localDay(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});

test("an existing daily note is only read", async () => {
  await withServer(toolResult({ path: "Journal/2026-01-02.md", exists: true, link }), async (port, received) => {
    assert.equal((await openDailyNote(callAt(port))).note.link, link);
    assert.deepEqual(
      received.map(({ body }) => body.params.arguments),
      [{ max_characters: 1 }],
    );
  });
});

test("a missing daily note is created, and a proposal waits", async () => {
  for (const [answer, saved] of [
    [{ path: "Journal/2026-01-02.md", exists: true, outcome: "applied", link }, "saved"],
    [{ path: "Journal/2026-01-02.md", exists: false, outcome: "proposed" }, "waiting"],
  ] as const) {
    const sent: Record<string, unknown>[] = [];
    const call: Call = async (_tool, args, read) => {
      sent.push(args);
      return read(sent.length === 1 ? { path: answer.path, exists: false } : answer);
    };
    assert.equal((await openDailyNote(call)).saved, saved);
    assert.deepEqual(sent, [{ max_characters: 1 }, { max_characters: 1, create: true }]);
  }
});

test("the message of a failed write says what to do", async () => {
  const error = { code: -32602, message: "Unknown tool: log_habit" };
  await withServer({ body: { jsonrpc: "2.0", id: 1, error } }, async (port) => {
    const failure = await checkHabit(callAt(port), "Habits/Stretch.md").catch((reason: unknown) => reason);
    assert.match(writeFailureMessage(failure), /Allow writing/);
  });
  assert.match(writeFailureMessage(new Note62Error("timeout", "x")), /Check whether/);
  assert.equal(writeFailureMessage(new Note62Error("refused", "Reason")), "Reason");
});

test("a form is cleared only when it still holds what was sent", () => {
  const sent = { text: "a", due: new Date("2026-01-02T12:00:00Z") };
  assert.equal(sameValues(sent, { text: "a", due: new Date("2026-01-02T12:00:00Z") }), true);
  assert.equal(sameValues(sent, { ...sent, text: "a b" }), false);
  assert.equal(sameValues(sent, { ...sent, due: new Date("2026-01-03T12:00:00Z") }), false);
});
