import { Color, Icon, List } from "@raycast/api";
import { useState } from "react";
import { EmptyState } from "./components/empty-state.tsx";
import { noLinkAccessory, NoteActions } from "./components/note-actions.tsx";
import { useItems } from "./components/use-items.ts";
import { groupTitle, inSections, isOverdue } from "./lib/present.ts";
import { readTasks, type Task } from "./lib/shapes.ts";

const VIEWS = [
  ["today", "Today"],
  ["overdue", "Overdue"],
  ["upcoming", "Upcoming"],
  ["in-progress", "In Progress"],
  ["postponed", "Postponed"],
  ["no-date", "No Date"],
  ["done", "Done"],
];

const STATE_ICONS: Record<string, Icon> = {
  "in-progress": Icon.CircleProgress50,
  done: Icon.CheckCircle,
  cancelled: Icon.XMarkCircle,
  postponed: Icon.Clock,
};

/** The tasks with the one thing that depends on the day of the page. */
function readTaskItems(value: unknown) {
  const { today, items, nextCursor } = readTasks(value);
  return { items: items.map((task) => ({ ...task, overdue: isOverdue(task, today) })), nextCursor };
}

export default function Tasks() {
  const [view, setView] = useState("today");
  const { items, error, isLoading, pagination, reload } = useItems("list_tasks", { view }, readTaskItems);
  return (
    <List
      isLoading={isLoading}
      pagination={pagination}
      searchBarPlaceholder="Filter tasks"
      searchBarAccessory={
        <List.Dropdown tooltip="View" onChange={setView}>
          {VIEWS.map(([value, title]) => (
            <List.Dropdown.Item key={value} value={value} title={title} />
          ))}
        </List.Dropdown>
      }
    >
      <EmptyState error={error} reload={reload} title="No Tasks" />
      {inSections(items).map(([group, tasks]) => (
        <List.Section key={group} title={groupTitle(group)}>
          {tasks.map((task) => (
            <List.Item
              key={task.id}
              icon={STATE_ICONS[task.state] ?? Icon.Circle}
              title={task.text}
              subtitle={task.noteTitle}
              keywords={task.tags}
              accessories={accessories(task)}
              actions={<NoteActions link={task.link} reload={reload} />}
            />
          ))}
        </List.Section>
      ))}
    </List>
  );
}

function accessories(task: Task & { overdue: boolean }): List.Item.Accessory[] {
  const result = noLinkAccessory(task.link);
  if (task.priority === "high") result.push({ icon: Icon.ExclamationMark, tooltip: "High priority" });
  if (task.due) {
    const text = task.overdue ? { value: task.due, color: Color.Red } : task.due;
    result.push({ icon: Icon.Calendar, text, tooltip: task.overdue ? "Overdue" : "Due" });
  }
  return result;
}
