import assert from "node:assert/strict";
import { test } from "node:test";
import { folderOf } from "../src/lib/present.ts";

test("the folder of a note is its path without the file name", () => {
  assert.equal(folderOf("Samples/Food/Bread.md"), "Samples/Food");
  assert.equal(folderOf("Bread.md"), "");
});
