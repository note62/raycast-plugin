import { getPreferenceValues } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { useRef } from "react";
import { callTool } from "../lib/client.ts";
import type { Page } from "../lib/shapes.ts";

/**
 * The items of a tool that answers in pages. They are only in memory: nothing of the vault is written to the disk,
 * so `useCachedPromise` is not used on purpose.
 */
export function useItems<Item>(
  tool: string,
  args: Record<string, unknown>,
  read: (structuredContent: unknown) => Page<Item>,
  execute = true,
) {
  const abortable = useRef<AbortController>(null);
  const { data, error, isLoading, pagination, revalidate } = usePromise(
    (name: string, argumentsJSON: string) =>
      async ({ cursor }: { cursor?: string }) => {
        const { port, token } = getPreferenceValues<Preferences>();
        const connection = { port: port || "47262", token, signal: abortable.current?.signal };
        const page = await callTool(connection, name, { ...JSON.parse(argumentsJSON), cursor }, read);
        return { data: page.items, hasMore: page.nextCursor !== undefined, cursor: page.nextCursor };
      },
    // As text, so that a new object with the same arguments is not a new call.
    [tool, JSON.stringify(args)],
    // The failure is shown in the list, see `EmptyState`.
    { abortable, execute, onError: () => {} },
  );
  return { items: (execute && data) || [], error, isLoading, pagination, reload: () => void revalidate() };
}
