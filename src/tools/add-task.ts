import type { Tool } from "@raycast/api";
import { callNote62 } from "../components/call-note62.ts";
import { addTask, addTaskInfo } from "../lib/ai.ts";

type Input = {
  /** What is to be done, without dates, tags and marks. */
  text: string;
  /** `YYYY-MM-DD`, or `YYYY-MM-DD HH:MM` with a time. */
  due?: string;
  /** The priority, only when the person named one. */
  priority?: "low" | "medium" | "high";
  /** Tags, separated by spaces or commas. */
  tags?: string;
};

export const confirmation: Tool.Confirmation<Input> = async (input) => ({
  message: "Add this task to Note62?",
  info: addTaskInfo(input),
});

/** Adds a task. Note62 chooses the note it goes to. */
export default function tool(input: Input) {
  return addTask(callNote62, input);
}
