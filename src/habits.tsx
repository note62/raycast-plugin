import { Color, Icon, List } from "@raycast/api";
import { EmptyState } from "./components/empty-state.tsx";
import { habitState } from "./components/habit-states.ts";
import { noLinkAccessory, NoteActions } from "./components/note-actions.tsx";
import { useItems } from "./components/use-items.ts";
import { readHabits, type Habit } from "./lib/shapes.ts";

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
  const { label, color } = habitState(habit.state);
  result.push({ tag: color ? { value: label, color } : label, tooltip: habit.hint });
  return result;
}
