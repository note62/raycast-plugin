import { Action, ActionPanel, Form, Icon, type LaunchProps } from "@raycast/api";
import { useForm } from "@raycast/utils";
import { useRef } from "react";
import { callNote62 } from "./components/call-note62.ts";
import { runWrite } from "./components/run-write.ts";
import { createNote, sameValues } from "./lib/writing.ts";

interface Values {
  title: string;
  content: string;
}

/** A new note in the Inbox. Note62 chooses the file name; a name that is taken gets a number. */
export default function NewNote({ draftValues }: LaunchProps<{ draftValues: Values }>) {
  // What the form holds now; `onSubmit` sees only what was sent.
  const latest = useRef<Values>(undefined);
  const { handleSubmit, itemProps, values, reset, focus } = useForm<Values>({
    initialValues: draftValues,
    validation: { title: (value) => (value?.trim() ? undefined : "Give the note a title") },
    onSubmit: async (sent) => {
      const { title, content } = sent;
      const titles = { failure: "The note was not created", success: "Note Created" };
      if (!(await runWrite("new-note", titles, () => createNote(callNote62, title, content)))) return false;
      // Something typed while the write ran stays.
      if (latest.current && sameValues(sent, latest.current)) {
        reset({ title: "", content: "" });
        focus("title");
      }
      return true;
    },
  });
  latest.current = values;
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
