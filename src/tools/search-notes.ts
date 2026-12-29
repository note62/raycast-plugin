import { callNote62 } from "../components/call-note62.ts";
import { searchNotes } from "../lib/ai.ts";

type Input = {
  /** Words that the note has to contain; case and diacritics do not matter. */
  query: string;
  /** `nextCursor` of the previous answer, for more notes. */
  cursor?: string;
};

/** Finds notes by the words in their name and text. Locked notes are never searched. */
export default function tool(input: Input) {
  return searchNotes(callNote62, input);
}
