import { getPreferenceValues } from "@raycast/api";
import { callTool } from "../lib/client.ts";

/** Calls a tool of Note62 with the port and the token from the settings of the extension. */
export function callNote62<T>(
  tool: string,
  args: Record<string, unknown>,
  read: (structuredContent: unknown) => T,
  signal?: AbortSignal,
): Promise<T> {
  const { port, token } = getPreferenceValues<Preferences>();
  return callTool({ port: port || "47262", token, signal }, tool, args, read);
}
