import type { Tool } from "@raycast/api";
import { callNote62 } from "../components/call-note62.ts";
import { completeTask } from "../lib/ai.ts";

type Input = {
  /** The `id` of the task from list-tasks. */
  id: string;
  /** The `text` of the task from list-tasks. Note62 changes nothing when it is not the text of this task. */
  text: string;
};

export const confirmation: Tool.Confirmation<Input> = async ({ text }) => ({
  message: "Mark this task as done?",
  info: [{ name: "Task", value: text }],
});

/** Marks one task as done. */
export default function tool(input: Input) {
  return completeTask(callNote62, input);
}
