import { callNote62 } from "../components/call-note62.ts";
import { listHabits } from "../lib/ai.ts";

/** Lists all habits with their goal, their state and whether today is checked. */
export default function tool() {
  return listHabits(callNote62);
}
