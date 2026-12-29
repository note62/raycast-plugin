import { ActionPanel, Widget } from "@raycast/api";
import { callNote62 } from "../components/call-note62.ts";
import { CardActions, CardEmptyState, OpenAll, useCard, type FullView } from "../components/widget-card.tsx";
import { readTaskCounts } from "../lib/shapes.ts";

const ALL: FullView = { command: "tasks", title: "Open Tasks" };

/** How many tasks are for today, overdue and done today. */
export default function DaySummary() {
  const { data, error, isLoading, reload } = useCard(() => callNote62("count_tasks", {}, readTaskCounts));
  const stats = data && [
    { id: "today", title: "Today", value: data.dueToday, tooltip: "Tasks for today, without the overdue ones" },
    { id: "overdue", title: "Overdue", value: data.overdue, tooltip: "Tasks that were due before today" },
    { id: "done", title: "Done", value: data.doneToday, tooltip: "Tasks done today" },
  ];
  return (
    <Widget.Stats isLoading={isLoading} actions={<CardActions error={error} reload={reload} all={ALL} />}>
      <CardEmptyState error={error} title="No counts yet" />
      {stats?.map(({ value, ...stat }) => (
        <Widget.Stats.Item
          key={stat.id}
          {...stat}
          value={String(value)}
          actions={
            <ActionPanel>
              <OpenAll all={ALL} />
            </ActionPanel>
          }
        />
      ))}
    </Widget.Stats>
  );
}
