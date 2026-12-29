import { callNote62 } from "../components/call-note62.ts";
import { readNote } from "../lib/ai.ts";

type Input = {
  /** The path of the note, as another tool gave it. */
  path: string;
  /** `nextStartLine` of the previous answer, to read on. */
  startLine?: number;
  /** `nextStartCharacter` of the previous answer, only together with `startLine`. */
  startCharacter?: number;
};

/** Reads the Markdown text of one note. A long note is cut; the answer says where to read on. */
export default function tool(input: Input) {
  return readNote(callNote62, input);
}
