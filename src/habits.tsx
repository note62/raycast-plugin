import { Action, Color, Icon, List } from "@raycast/api";
import { callNote62 } from "./components/call-note62.ts";
import { EmptyState } from "./components/empty-state.tsx";
import { habitState } from "./components/habit-states.ts";
import { noLinkAccessory, NoteActions } from "./components/note-actions.tsx";
import { runWrite } from "./components/run-write.ts";
import { useItems } from "./components/use-items.ts";
import { readHabits, type Habit } from "./lib/shapes.ts";
import { checkHabit, uncheckHabit } from "./lib/writing.ts";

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
          actions={
            <NoteActions link={habit.link} reload={reload}>
              <HabitAction habit={habit} reload={reload} />
            </NoteActions>
          }
        />
      ))}
    </List>
  );
}

function HabitAction({ habit, reload }: { habit: Habit; reload: () => void }) {
  const { path, checkedToday } = habit;
  async function toggle() {
    const titles = checkedToday
      ? { failure: "The check was not undone", success: "Check Undone" }
      : { failure: "The habit was not checked", success: "Habit Checked" };
    await runWrite(`habit:${path}`, titles, () => (checkedToday ? uncheckHabit : checkHabit)(callNote62, path));
    reload();
  }
  return (
    <Action
      title={checkedToday ? "Undo Today" : "Check Today"}
      icon={checkedToday ? Icon.Circle : Icon.CheckCircle}
      onAction={toggle}
    />
  );
}

function accessories(habit: Habit): List.Item.Accessory[] {
  const result = noLinkAccessory(habit.link);
  if (habit.progress) result.push({ text: `${habit.progress.done}/${habit.progress.target}`, tooltip: "Progress" });
  const { label, color } = habitState(habit.state);
  result.push({ tag: color ? { value: label, color } : label, tooltip: habit.hint });
  return result;
}
