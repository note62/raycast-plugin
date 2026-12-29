import assert from "node:assert/strict";
import { test } from "node:test";
import { callTool, Note62Error, type Call } from "../src/lib/client.ts";
import { checkHabit, createDailyNote, writeFailureMessage } from "../src/lib/writing.ts";
import { TOKEN, toolResult, withServer } from "./server.ts";

const callAt =
  (port: number): Call =>
  (tool, args, read) =>
    callTool({ port: String(port), token: TOKEN }, tool, args, read);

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
  await withServer(toolResult({ outcome: "unchanged" }), (port) => checkHabit(callAt(port), "Habits/Stretch.md"));
});

test("a proposal or an unknown outcome is not a success", async () => {
  for (const [outcome, message] of [
    ["proposed", /proposal/],
    ["new-outcome", /did not save/],
  ] as const) {
    await withServer(toolResult({ outcome }), async (port) => {
      await assert.rejects(checkHabit(callAt(port), "Habits/Stretch.md"), { name: "Note62Error", message });
    });
  }
});

test("creates the daily note and returns its link", async () => {
  const answer = { path: "Journal/2026-01-02.md", outcome: "applied", exists: true, created: true, link };
  await withServer(toolResult(answer), async (port, received) => {
    assert.equal((await createDailyNote(callAt(port))).link, link);
    assert.deepEqual(received[0].body.params.arguments, { max_characters: 1, create: true });
  });
});

test("a daily note that only waits as a proposal is a failure", async () => {
  const answer = { path: "Journal/2026-01-02.md", outcome: "proposed", exists: false, created: false };
  await withServer(toolResult(answer), async (port) => {
    await assert.rejects(createDailyNote(callAt(port)), /proposal/);
  });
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
