import { usePromise } from "@raycast/utils";
import { useRef } from "react";
import type { Page } from "../lib/shapes.ts";
import { callNote62 } from "./call-note62.ts";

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
        const pageArguments = { ...JSON.parse(argumentsJSON), cursor };
        const page = await callNote62(name, pageArguments, read, abortable.current?.signal);
        return { data: page.items, hasMore: page.nextCursor !== undefined, cursor: page.nextCursor };
      },
    // As text, so that a new object with the same arguments is not a new call.
    [tool, JSON.stringify(args)],
    // The failure is shown in the list, see `EmptyState`.
    { abortable, execute, onError: () => {} },
  );
  return { items: (execute && data) || [], error, isLoading, pagination, reload: () => void revalidate() };
}
