import { Color, Icon, List } from "@raycast/api";
import { EmptyState } from "./components/empty-state.tsx";
import { noLinkAccessory, NoteActions } from "./components/note-actions.tsx";
import { useItems } from "./components/use-items.ts";
import { readHabits, type Habit } from "./lib/shapes.ts";

const STATES: Record<string, { label: string; color?: Color }> = {
  done: { label: "Done", color: Color.Green },
  "done-today": { label: "Done Today", color: Color.Green },
  open: { label: "Open" },
  urgent: { label: "Urgent", color: Color.Orange },
  missed: { label: "Missed", color: Color.Red },
  "unreadable-goal": { label: "Unreadable Goal", color: Color.Yellow },
};

export default function Habits() {
  const { items, error, isLoading, pagination, reload } = useItems("list_habits", {}, readHabits);
  return (
    <List isLoading={isLoading} pagination={pagination} searchBarPlaceholder="Filter habits">
      <EmptyState error={error} reload={reload} title="No Habits" />
      {items.map((habit) => (
        <List.Item
          key={habit.path}
          icon={habit.checkedToday ? { source: Icon.CheckCircle, tintColor: Color.Green } : Icon.Circle}
          title={habit.name}
          subtitle={habit.goal}
          accessories={accessories(habit)}
          actions={<NoteActions link={habit.link} reload={reload} />}
        />
      ))}
    </List>
  );
}

function accessories(habit: Habit): List.Item.Accessory[] {
  const result = noLinkAccessory(habit.link);
  if (habit.progress) result.push({ text: `${habit.progress.done}/${habit.progress.target}`, tooltip: "Progress" });
  const { label, color } = STATES[habit.state] ?? { label: habit.state };
  result.push({ tag: color ? { value: label, color } : label, tooltip: habit.hint });
  return result;
}
