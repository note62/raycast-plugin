import { createServer, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";

export const TOKEN = "synthetic-token";

export interface Received {
  method?: string;
  url?: string;
  headers: IncomingHttpHeaders;
  body: {
    jsonrpc: string;
    id: number;
    method: string;
    params: { name: string; arguments: unknown; _meta: Record<string, unknown> };
  };
}

export interface Reply {
  status?: number;
  headers?: Record<string, string>;
  /** An object is sent as JSON, a string as it is. */
  body?: unknown;
  /** Sends the headers and the start of the body, and never the rest. */
  stalls?: boolean;
}

/** A successful answer of a tool, as Note62 sends it. */
export function toolResult(structuredContent: unknown, interfaceVersion: unknown = 1): Reply {
  return {
    body: {
      jsonrpc: "2.0",
      id: 1,
      result: {
        resultType: "complete",
        content: [{ type: "text", text: "text for agents" }],
        structuredContent,
        isError: false,
        _meta: { "io.modelcontextprotocol/serverInfo": { name: "note62", version: "0.0.1", interfaceVersion } },
      },
    },
  };
}

/** Runs `use` against a small server on a free port of 127.0.0.1 that gives one answer to everything. */
export async function withServer(
  reply: Reply,
  use: (port: number, received: Received[]) => Promise<void>,
): Promise<void> {
  const received: Received[] = [];
  const server = createServer((request, response) => {
    let text = "";
    request.on("data", (chunk) => (text += chunk));
    request.on("end", () => {
      received.push({
        method: request.method,
        url: request.url,
        headers: request.headers,
        body: text ? JSON.parse(text) : undefined,
      });
      response.writeHead(reply.status ?? 200, { "Content-Type": "application/json", ...reply.headers });
      if (reply.stalls) {
        response.write("{");
        return;
      }
      response.end(typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body ?? {}));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await use((server.address() as AddressInfo).port, received);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}
