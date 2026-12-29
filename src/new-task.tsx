import { Action, ActionPanel, Form, Icon, type LaunchProps } from "@raycast/api";
import { callNote62 } from "./components/call-note62.ts";
import { useWriteForm } from "./components/use-write-form.ts";
import { addTask, localDay } from "./lib/writing.ts";

interface Values {
  text: string;
  due: Date | null;
  priority: string;
  tags: string;
}

/** A new task in the note of tasks in the Inbox. */
export default function NewTask({ draftValues }: LaunchProps<{ draftValues: Values }>) {
  const { handleSubmit, itemProps } = useWriteForm<Values>({
    name: "new-task",
    failure: "The task was not added",
    success: "Task Added",
    write: ({ text, due, priority, tags }) =>
      addTask(callNote62, { text, priority, tags, due: due ? localDay(due) : undefined }),
    next: () => ({ text: "", due: null, priority: "", tags: "" }),
    first: "text",
    validation: { text: (value) => (value?.trim() ? undefined : "Write the task") },
    initialValues: draftValues,
  });
  return (
    <Form
      enableDrafts
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Add Task" icon={Icon.Plus} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField title="Task" placeholder="What has to be done" {...itemProps.text} />
      <Form.DatePicker title="Due Date" type={Form.DatePicker.Type.Date} {...itemProps.due} />
      <Form.Dropdown title="Priority" {...itemProps.priority}>
        <Form.Dropdown.Item value="" title="None" />
        <Form.Dropdown.Item value="low" title="Low" />
        <Form.Dropdown.Item value="medium" title="Medium" />
        <Form.Dropdown.Item value="high" title="High" />
      </Form.Dropdown>
      <Form.TextField title="Tags" placeholder="home, work" {...itemProps.tags} />
    </Form>
  );
}
