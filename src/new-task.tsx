import { Action, ActionPanel, Form, Icon, type LaunchProps } from "@raycast/api";
import { useForm } from "@raycast/utils";
import { callNote62 } from "./components/call-note62.ts";
import { runWrite } from "./components/run-write.ts";
import { addTask, localDay } from "./lib/writing.ts";

interface Values {
  text: string;
  due: Date | null;
  priority: string;
  tags: string;
}

/** A new task in the note of tasks in the Inbox. */
export default function NewTask({ draftValues }: LaunchProps<{ draftValues: Values }>) {
  const { handleSubmit, itemProps, reset, focus } = useForm<Values>({
    initialValues: draftValues,
    validation: { text: (value) => (value?.trim() ? undefined : "Write the task") },
    onSubmit: async ({ text, due, priority, tags }) => {
      const task = { text, priority, tags, due: due ? localDay(due) : undefined };
      const titles = { failure: "The task was not added", success: "Task Added" };
      // After a failure the form stays as it is.
      if (!(await runWrite("new-task", titles, () => addTask(callNote62, task)))) return false;
      reset({ text: "", due: null, priority: "", tags: "" });
      focus("text");
      return true;
    },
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
