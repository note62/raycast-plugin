/** The version of the structured answers this extension reads (`serverInfo.interfaceVersion`). */
const INTERFACE_VERSION = 1;
const PROTOCOL_VERSION = "2026-07-28";
const DEFAULT_TIMEOUT_MS = 10_000;

export type FailureKind =
  | "not-running"
  | "invalid-token"
  | "invalid-port"
  | "no-vault"
  | "unsupported-version"
  | "unknown-shape"
  | "timeout"
  | "refused";

export class Note62Error extends Error {
  readonly kind: FailureKind;

  constructor(kind: FailureKind, message: string) {
    super(message);
    this.name = "Note62Error";
    this.kind = kind;
  }
}

export interface Connection {
  port: string;
  token: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/** Calls a tool of Note62; the connection is already in it. */
export type Call = <T>(tool: string, args: Record<string, unknown>, read: (value: unknown) => T) => Promise<T>;

/**
 * Calls one tool of the MCP server of Note62 on this Mac and reads its `structuredContent` with `read`.
 *
 * Every call is a stateless request: there is no session to keep or to renew when the app restarts.
 */
export async function callTool<T>(
  connection: Connection,
  name: string,
  args: Record<string, unknown>,
  read: (structuredContent: unknown) => T,
): Promise<T> {
  const { status, body } = await post(connection, {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
      name,
      arguments: args,
      _meta: {
        "io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
        "io.modelcontextprotocol/clientCapabilities": {},
      },
    },
  });
  if (status === 401) throw new Note62Error("invalid-token", "Note62 does not accept the token.");
  if (status === 503) throw new Note62Error("no-vault", "No vault is open in Note62.");
  if (status === 429) throw new Note62Error("refused", "Note62 got too many requests. Try again in a moment.");
  if (status !== 200) throw unknownShape(`HTTP status ${status}`);
  return read(structuredContent(body, name));
}

export function unknownShape(where: string): Note62Error {
  return new Note62Error("unknown-shape", `The answer has an unknown shape (${where}).`);
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function post(connection: Connection, message: object): Promise<{ status: number; body: string }> {
  const port = /^\d{1,5}$/.test(connection.port.trim()) ? Number(connection.port) : 0;
  if (port < 1 || port > 65_535) throw new Note62Error("invalid-port", "The port has to be a number from 1 to 65535.");
  const token = connection.token.trim();
  // Anything else cannot be in a header; `fetch` would name the token in its error.
  if (!/^[\x21-\x7e]+$/.test(token)) throw new Note62Error("invalid-token", "The token is empty or not complete.");

  const timeout = AbortSignal.timeout(connection.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(`http://127.0.0.1:${port}/mcp`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(message),
      // The token belongs to this address only.
      redirect: "manual",
      signal: connection.signal ? AbortSignal.any([connection.signal, timeout]) : timeout,
    });
    return { status: response.status, body: await response.text() };
  } catch (error) {
    if (connection.signal?.aborted) throw new DOMException("The call was cancelled.", "AbortError");
    if (timeout.aborted) throw new Note62Error("timeout", "Note62 did not answer in time.");
    const cause = error instanceof Error ? error.cause : undefined;
    if (isObject(cause) && cause.code === "ECONNREFUSED") {
      throw new Note62Error("not-running", "Nothing listens on the port of Note62.");
    }
    throw unknownShape("the connection broke");
  }
}

function structuredContent(body: string, tool: string): unknown {
  let answer: unknown;
  try {
    answer = JSON.parse(body);
  } catch {
    throw unknownShape("not JSON");
  }
  if (!isObject(answer)) throw unknownShape("not an object");
  if (isObject(answer.error)) {
    const message = typeof answer.error.message === "string" ? answer.error.message : "Note62 refused the call.";
    if (message.startsWith("Unknown tool")) {
      throw new Note62Error("unsupported-version", `This version of Note62 does not offer "${tool}".`);
    }
    throw new Note62Error("refused", message);
  }
  const result = answer.result;
  if (!isObject(result)) throw unknownShape("no result");
  if (result.isError === true) throw new Note62Error("refused", errorText(result.content));

  const meta = isObject(result._meta) ? result._meta : {};
  const server = meta["io.modelcontextprotocol/serverInfo"];
  const version = isObject(server) ? server.interfaceVersion : undefined;
  if (version !== INTERFACE_VERSION) {
    const newer = typeof version === "number" && version > INTERFACE_VERSION;
    throw new Note62Error(
      "unsupported-version",
      newer ? "Note62 is newer than this extension. Update the extension." : "This version of Note62 is too old.",
    );
  }
  if (result.structuredContent === undefined) throw unknownShape("no structuredContent");
  return result.structuredContent;
}

function errorText(content: unknown): string {
  const first: unknown = Array.isArray(content) ? content[0] : undefined;
  return isObject(first) && typeof first.text === "string" ? first.text : "Note62 refused the call.";
}
