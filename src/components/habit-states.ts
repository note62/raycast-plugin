import { Color } from "@raycast/api";

const STATES: Record<string, { label: string; color?: Color }> = {
  done: { label: "Done", color: Color.Green },
  "done-today": { label: "Done Today", color: Color.Green },
  open: { label: "Open" },
  urgent: { label: "Urgent", color: Color.Orange },
  missed: { label: "Missed", color: Color.Red },
  "unreadable-goal": { label: "Unreadable Goal", color: Color.Yellow },
};

/** The label and the color of the state of a habit; a state added later stays as it is. */
export function habitState(state: string): { label: string; color?: Color } {
  return STATES[state] ?? { label: state };
}
