import type { Tool } from "@raycast/api";
import { callNote62 } from "../components/call-note62.ts";
import { addJournalEntry, journalEntryInfo } from "../lib/ai.ts";

type Input = {
  /** The `id` of the journal from list-journals. */
  journal: string;
  /** The entry in Markdown. */
  text: string;
  /** The day as `YYYY-MM-DD`, only when the person named one. */
  date?: string;
};

export const confirmation: Tool.Confirmation<Input> = async (input) => ({
  message: "Add this entry to the journal?",
  info: await journalEntryInfo(callNote62, input),
});

/** Adds a new entry to a journal. An entry that is there is never changed. */
export default function tool(input: Input) {
  return addJournalEntry(callNote62, input);
}
