import { Color, Icon, Widget } from "@raycast/api";
import { callNote62 } from "../components/call-note62.ts";
import {
  CARD_LIMIT,
  CardActions,
  CardEmptyState,
  itemActions,
  useCard,
  type FullView,
} from "../components/widget-card.tsx";
import { isOverdue, shortDue } from "../lib/present.ts";
import { readTasks, type Task } from "../lib/shapes.ts";

const ALL: FullView = { command: "tasks", title: "Show All Tasks" };

/** The overdue tasks and the ones for today, in the order of Note62: the overdue ones first. */
export default function TasksToday() {
  const { data, error, isLoading, reload } = useCard(() =>
    callNote62("list_tasks", { view: "today", limit: CARD_LIMIT }, readTasks),
  );
  return (
    <Widget.List
      isLoading={isLoading}
      layout={Widget.List.Layout.Rows}
      actions={<CardActions error={error} reload={reload} all={ALL} />}
    >
      <CardEmptyState error={error} title="No tasks for today" subtitle="Nothing is overdue" />
      {data?.items.map((task) => (
        <Widget.List.Item
          key={task.id}
          id={task.id}
          icon={task.state === "in-progress" ? Icon.CircleProgress50 : Icon.Circle}
          title={task.text}
          accessories={accessories(task, data.today)}
          actions={itemActions(task.link, ALL)}
        />
      ))}
    </Widget.List>
  );
}

function accessories(task: Task, today: string): Widget.Accessory[] {
  const text = shortDue(task.due, today);
  if (!text) return [];
  const overdue = isOverdue(task, today);
  return [{ text: overdue ? { value: text, color: Color.Red } : text, tooltip: overdue ? "Overdue" : "Due today" }];
}
