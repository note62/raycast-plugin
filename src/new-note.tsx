import { Action, ActionPanel, Form, Icon, type LaunchProps } from "@raycast/api";
import { callNote62 } from "./components/call-note62.ts";
import { useWriteForm } from "./components/use-write-form.ts";
import { createNote } from "./lib/writing.ts";

interface Values {
  title: string;
  content: string;
}

/** A new note in the Inbox. Note62 chooses the file name; a name that is taken gets a number. */
export default function NewNote({ draftValues }: LaunchProps<{ draftValues: Values }>) {
  const { handleSubmit, itemProps } = useWriteForm<Values>({
    name: "new-note",
    failure: "The note was not created",
    success: "Note Created",
    write: ({ title, content }) => createNote(callNote62, title, content),
    next: () => ({ title: "", content: "" }),
    first: "title",
    validation: { title: (value) => (value?.trim() ? undefined : "Give the note a title") },
    initialValues: draftValues,
  });
  return (
    <Form
      enableDrafts
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Create Note" icon={Icon.Plus} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField title="Title" placeholder="Name of the note" {...itemProps.title} />
      <Form.TextArea title="Content" placeholder="Markdown (optional)" enableMarkdown {...itemProps.content} />
    </Form>
  );
}
