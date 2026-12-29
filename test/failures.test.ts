import assert from "node:assert/strict";
import { test } from "node:test";
import { Note62Error } from "../src/lib/client.ts";
import { cardFailureText, failureKind, failureText } from "../src/lib/failures.ts";

test("a card says why it is empty", () => {
  assert.equal(cardFailureText(new Note62Error("not-running", "x")).title, "Note62 is not running");
  assert.equal(cardFailureText(new Note62Error("invalid-token", "x")).title, "Token not valid");
  assert.equal(failureText(new Note62Error("no-vault", "x")).title, "No Vault Is Open");
});

test("a card never has the message of the error, which can name a note", () => {
  const text = cardFailureText(new Note62Error("refused", "Note not found: Samples/Secret.md"));
  assert.doesNotMatch(JSON.stringify(text), /Secret/);
});

test("an error of another kind is an unknown answer", () => {
  assert.equal(failureKind(new TypeError("Samples/Secret.md")), "unknown-shape");
});
