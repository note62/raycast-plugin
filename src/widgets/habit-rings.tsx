import { Action, ActionPanel, Icon, open, Widget } from "@raycast/api";
import { callNote62 } from "../components/call-note62.ts";
import { habitState } from "../components/habit-states.ts";
import { runWrite } from "../components/run-write.ts";
import {
  CARD_LIMIT,
  CardActions,
  CardEmptyState,
  OpenAll,
  useCard,
  type FullView,
} from "../components/widget-card.tsx";
import { readAllPages } from "../lib/pages.ts";
import { habitGauge, openHabitsFirst } from "../lib/present.ts";
import { readHabits, type Habit } from "../lib/shapes.ts";
import { checkHabit } from "../lib/writing.ts";

const ALL: FullView = { command: "habits", title: "Show All Habits" };

/** The habits as rings. A click checks today; a habit that is checked opens its note instead. */
export default function HabitRings() {
  // All pages, not only the habits that fit: the ones that wait for today come first.
  const { data, error, isLoading, reload } = useCard(() => readAllPages(callNote62, "list_habits", readHabits));
  const habits = openHabitsFirst(data ?? []).slice(0, CARD_LIMIT);
  return (
    <Widget.Gauges isLoading={isLoading} actions={<CardActions error={error} reload={reload} all={ALL} />}>
      <CardEmptyState error={error} title="No habits" subtitle="Add one in Note62" />
      {habits.map((habit) => {
        const { label, color } = habitState(habit.state);
        return (
          <Widget.Gauges.Item
            key={habit.path}
            id={habit.path}
            title={habit.name}
            subtitle={`${label}, ${habit.goal}`}
            {...habitGauge(habit)}
            color={color}
            actions={<HabitActions habit={habit} reload={reload} />}
          />
        );
      })}
    </Widget.Gauges>
  );
}

function HabitActions({ habit, reload }: { habit: Habit; reload: () => Promise<void> }) {
  const { path, link, checkedToday } = habit;
  const check = async () => {
    await runWrite(`habit:${path}`, { failure: "The habit was not checked" }, () => checkHabit(callNote62, path));
    // The card is read again in any case, so it shows what is really saved.
    await reload();
  };
  return (
    <ActionPanel>
      {!checkedToday && <Action title="Check Today" icon={Icon.CheckCircle} onAction={check} />}
      {link && <Action title="Open in Note62" icon={Icon.AppWindow} onAction={() => open(link)} />}
      <OpenAll all={ALL} />
    </ActionPanel>
  );
}
