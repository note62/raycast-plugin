import { unknownShape, type Call } from "./client.ts";
import type { Page } from "./shapes.ts";

/** The most items Note62 puts on one page. */
const PAGE_LIMIT = 100;
/** Far more than a list for a card has; it only stops a cursor that never ends. */
const MAX_PAGES = 20;

/** The items of all pages, for a list that is sorted again and so needs all of them. */
export async function readAllPages<Item>(
  call: Call,
  tool: string,
  read: (structuredContent: unknown) => Page<Item>,
): Promise<Item[]> {
  const items: Item[] = [];
  let cursor: string | undefined;
  for (let count = 0; count < MAX_PAGES; count += 1) {
    const page = await call(tool, { limit: PAGE_LIMIT, ...(cursor !== undefined && { cursor }) }, read);
    items.push(...page.items);
    cursor = page.nextCursor;
    if (cursor === undefined) return items;
  }
  throw unknownShape("the pages do not end");
}
