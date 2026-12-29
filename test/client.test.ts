import assert from "node:assert/strict";
import { test } from "node:test";
import { callTool, Note62Error, type FailureKind } from "../src/lib/client.ts";
import { TOKEN, toolResult, withServer, type Reply } from "./server.ts";

const readAnything = (value: unknown) => value;

function call(port: number, token = TOKEN, timeoutMs = 2000, signal?: AbortSignal) {
  return callTool({ port: String(port), token, timeoutMs, signal }, "list_tasks", { view: "today" }, readAnything);
}

async function failure(promise: Promise<unknown>): Promise<Note62Error> {
  try {
    await promise;
  } catch (error) {
    assert.ok(error instanceof Note62Error, String(error));
    return error;
  }
  assert.fail("The call has to fail.");
}

async function assertFailure(reply: Reply, kind: FailureKind) {
  await withServer(reply, async (port) => assert.equal((await failure(call(port))).kind, kind));
}

test("sends one stateless tools/call with the token in the header", async () => {
  await withServer(toolResult({ items: [] }), async (port, received) => {
    assert.deepEqual(await call(port, `  ${TOKEN}\n`), { items: [] });
    assert.equal(received.length, 1);
    const [request] = received;
    assert.equal(request.method, "POST");
    assert.equal(request.url, "/mcp");
    assert.equal(request.headers.host, `127.0.0.1:${port}`);
    assert.equal(request.headers.origin, undefined);
    assert.equal(request.headers.authorization, `Bearer ${TOKEN}`);
    assert.equal(request.headers["content-type"], "application/json");
    assert.equal(request.body.method, "tools/call");
    assert.equal(request.body.params.name, "list_tasks");
    assert.deepEqual(request.body.params.arguments, { view: "today" });
    assert.deepEqual(request.body.params._meta, {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": {},
    });
    assert.ok(!JSON.stringify(request.body).includes(TOKEN));
  });
});

test("tells that Note62 is not running", async () => {
  let closedPort = 0;
  await withServer({}, async (port) => void (closedPort = port));
  assert.equal((await failure(call(closedPort))).kind, "not-running");
});

test("tells that the token is not valid", async () => {
  await assertFailure({ status: 401, body: "Unauthorized\n" }, "invalid-token");
});

test("does not send a token that is empty or cannot be in a header", async () => {
  await withServer(toolResult({}), async (port, received) => {
    for (const token of ["", "  ", "two\nlines", "žluťoučký"]) {
      const error = await failure(call(port, token));
      assert.equal(error.kind, "invalid-token");
      assert.ok(!token.trim() || !error.message.includes(token));
    }
    assert.equal(received.length, 0);
  });
});

test("tells that no vault is open", async () => {
  await assertFailure({ status: 503, body: "No vault is open in Note62.\n" }, "no-vault");
});

test("tells an answer of an unknown shape", async () => {
  await assertFailure({ body: "<html></html>" }, "unknown-shape");
  await assertFailure({ body: "null" }, "unknown-shape");
  await assertFailure({ body: { jsonrpc: "2.0", id: 1 } }, "unknown-shape");
  await assertFailure({ status: 404, body: "Not found\n" }, "unknown-shape");
  await assertFailure(toolResult(undefined), "unknown-shape");
});

test("does not follow a redirect with the token", async () => {
  await withServer(toolResult({}), async (target, received) => {
    const headers = { Location: `http://127.0.0.1:${target}/mcp` };
    await assertFailure({ status: 307, headers }, "unknown-shape");
    assert.equal(received.length, 0);
  });
});

test("reads only the interface version it knows", async () => {
  await assertFailure(toolResult({}, null), "unsupported-version");
  await assertFailure(toolResult({}, 2), "unsupported-version");
});

test("tells that the app is too old for the tool", async () => {
  const error = { code: -32602, message: "Unknown tool: list_tasks" };
  await assertFailure({ body: { jsonrpc: "2.0", id: 1, error } }, "unsupported-version");
});

test("passes on the message of a refused call", async () => {
  const reply = toolResult(undefined);
  Object.assign((reply.body as { result: object }).result, {
    isError: true,
    content: [{ type: "text", text: "The query must have 1 to 500 characters." }],
  });
  await withServer(reply, async (port) => {
    const error = await failure(call(port));
    assert.equal(error.kind, "refused");
    assert.equal(error.message, "The query must have 1 to 500 characters.");
  });
  await assertFailure({ body: { jsonrpc: "2.0", id: 1, error: { code: -32603, message: "Failed" } } }, "refused");
  await assertFailure({ status: 429, body: "Too many requests\n" }, "refused");
});

test("gives up after the time limit, also in the middle of an answer", async () => {
  await withServer({ stalls: true }, async (port) => {
    assert.equal((await failure(call(port, TOKEN, 100))).kind, "timeout");
  });
});

test("a cancelled call is not a failure of Note62", async () => {
  await withServer({ stalls: true }, async (port) => {
    const controller = new AbortController();
    const promise = call(port, TOKEN, 2000, controller.signal);
    setTimeout(() => controller.abort(), 50);
    await assert.rejects(promise, { name: "AbortError" });
  });
});

test("refuses a port that is not one", async () => {
  for (const port of ["", "0", "65536", "47262/x", "1e3", "@example.com"]) {
    const options = { port, token: TOKEN };
    assert.equal((await failure(callTool(options, "list_tasks", {}, readAnything))).kind, "invalid-port");
  }
});
