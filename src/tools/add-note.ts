import type { Tool } from "@raycast/api";
import { callNote62 } from "../components/call-note62.ts";
import { addNote, addNoteInfo } from "../lib/ai.ts";

type Input = {
  /** The title of the note; it becomes its file name. */
  title: string;
  /** The text of the note in Markdown, without the title. */
  content: string;
};

export const confirmation: Tool.Confirmation<Input> = async (input) => ({
  message: "Add this note to Note62?",
  info: addNoteInfo(input),
});

/** Writes a new note into the Inbox. */
export default function tool(input: Input) {
  return addNote(callNote62, input);
}
