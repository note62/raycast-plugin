import assert from "node:assert/strict";
import { test } from "node:test";
import { callTool, Note62Error } from "../src/lib/client.ts";
import { readFavorites, readRecentNotes } from "../src/lib/shapes.ts";
import { TOKEN, toolResult, withServer } from "./server.ts";

const link = "note62://open?vault=00000000-0000-4000-8000-000000000001&note=sample-1";
const note = { path: "Samples/Bread.md", title: "Bread", name: "Bread" };

const isUnknownShape = (error: unknown) => error instanceof Note62Error && error.kind === "unknown-shape";

test("reads recent notes and favorites", () => {
  const full = { ...note, modified: "2026-01-02T03:04:05Z", link };
  assert.deepEqual(readRecentNotes({ items: [note, full] }), { items: [note, full] });
  const file = { path: "Samples/Plan.csv", title: "Plan", name: "Plan", kind: "file" };
  assert.deepEqual(readFavorites({ items: [file], nextCursor: "o20" }), { items: [file], nextCursor: "o20" });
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
