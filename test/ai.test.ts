import assert from "node:assert/strict";
import { test } from "node:test";
import * as ai from "../src/lib/ai.ts";
import { callTool, Note62Error, type Call } from "../src/lib/client.ts";
import { TOKEN, toolResult, withServer, type Reply } from "./server.ts";

async function run(reply: Reply, use: (call: Call) => Promise<unknown>) {
  const sent: { name: string; arguments: unknown }[] = [];
  await withServer(reply, async (port, received) => {
    await use((tool, args, read) => callTool({ port: String(port), token: TOKEN }, tool, args, read));
    sent.push(...received.map(({ body }) => ({ name: body.params.name, arguments: body.params.arguments })));
  });
  return sent;
}

const note = {
  path: "A.md",
  title: "A",
  version: "v1",
  totalLines: 9,
  startLine: 1,
  endLine: 2,
  text: "synthetic",
  truncated: true,
  nextStartLine: 3,
};

test("reading a note gives the text and where to continue", async () => {
  const sent = await run(toolResult({ ...note, extra: 1 }), async (call) => {
    assert.deepEqual(await ai.readNote(call, { path: "A.md", startLine: 1 }), note);
  });
  assert.deepEqual(sent, [{ name: "read_note", arguments: { path: "A.md", start_line: 1 } }]);
});

test("searching and listing pass only what was asked for", async () => {
  const empty = toolResult({ items: [], today: "2026-01-31" });
  assert.deepEqual(await run(empty, (call) => ai.searchNotes(call, { query: "word" })), [
    { name: "search_notes", arguments: { query: "word", limit: 20 } },
  ]);
  assert.deepEqual(await run(empty, (call) => ai.listTasks(call, { view: "overdue", cursor: "o50" })), [
    { name: "list_tasks", arguments: { view: "overdue", limit: 50, cursor: "o50" } },
  ]);
  assert.deepEqual(await run(empty, (call) => ai.listHabits(call)), [
    { name: "list_habits", arguments: { limit: 100 } },
  ]);
});

test("a proposal is never reported as saved", async () => {
  await run(toolResult({ path: "A.md", outcome: "proposed" }), async (call) => {
    const result = await ai.addNote(call, { title: "A", content: "synthetic" });
    assert.equal(result.status, "waiting_for_approval");
    assert.match(result.message, /not saved/);
  });
  await run(toolResult({ path: "A.md", outcome: "applied" }), async (call) => {
    assert.equal((await ai.addTask(call, { text: "synthetic" })).status, "saved");
  });
});

test("a failed write says not to send it again", async () => {
  const reply = { status: 500 };
  const sent = await run(reply, (call) =>
    assert.rejects(ai.completeTask(call, { id: "i", text: "synthetic" }), /Do not repeat/),
  );
  assert.equal(sent.length, 1);
});

test("a confirmation shows everything that will be written", () => {
  assert.deepEqual(ai.addTaskInfo({ text: "synthetic", due: "2026-02-01", tags: "#home work" }), [
    { name: "Task", value: "synthetic" },
    { name: "Due", value: "2026-02-01" },
    { name: "Priority", value: undefined },
    { name: "Tags", value: "home, work" },
  ]);
});

test("an unreadable note is an error", async () => {
  await run(toolResult({ ...note, truncated: "no" }), (call) =>
    assert.rejects(ai.readNote(call, { path: "A.md" }), Note62Error),
  );
});

test("a list with only open journals says that a permission may be missing", async () => {
  const journal = (state: string) => ({ id: state, name: "Sample", state });
  for (const [states, hint] of [
    [[], true],
    [["open"], true],
    [["open", "closed"], false],
  ] as const) {
    await run(toolResult({ items: states.map(journal) }), async (call) => {
      const answer = await ai.listJournals(call);
      assert.equal(answer.journals.length, states.length);
      assert.equal("hint" in answer, hint);
    });
  }
});

test("a journal entry is confirmed with the name of the journal and sent once", async () => {
  const journals = { items: [{ id: "j1", name: "Sample", state: "locked" }] };
  await run(toolResult(journals), async (call) => {
    const info = await ai.journalEntryInfo(call, { journal: "j1", text: "synthetic" });
    assert.deepEqual(info[0], { name: "Journal", value: "Sample" });
    await assert.rejects(ai.journalEntryInfo(call, { journal: "other", text: "synthetic" }), /not found/);
  });
  const sent = await run(toolResult({ outcome: "applied" }), (call) =>
    ai.addJournalEntry(call, { journal: "j1", text: "synthetic" }),
  );
  assert.deepEqual(sent, [{ name: "add_journal_entry", arguments: { journal: "j1", text: "synthetic" } }]);
});
