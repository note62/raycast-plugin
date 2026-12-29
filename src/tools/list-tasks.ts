import { callNote62 } from "../components/call-note62.ts";
import { listTasks } from "../lib/ai.ts";

type Input = {
  /** The view, `today` when left out. */
  view?: "today" | "overdue" | "upcoming" | "in-progress" | "postponed" | "no-date" | "done";
  /** `nextCursor` of the previous answer, for more tasks. */
  cursor?: string;
};

/** Lists the tasks of one view, with the day of Note62 in `today`. */
export default function tool(input: Input) {
  return listTasks(callNote62, input);
}
