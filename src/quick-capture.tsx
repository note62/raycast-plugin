import { Action, ActionPanel, Form, Icon, type LaunchProps } from "@raycast/api";
import { callNote62 } from "./components/call-note62.ts";
import { useWriteForm } from "./components/use-write-form.ts";
import { capture } from "./lib/writing.ts";

interface Values {
  text: string;
}

/** A text at the end of the quick note, to sort later. */
export default function QuickCapture({ draftValues }: LaunchProps<{ draftValues: Values }>) {
  const { handleSubmit, itemProps } = useWriteForm<Values>({
    name: "quick-capture",
    failure: "The text was not saved",
    success: "Captured",
    write: ({ text }) => capture(callNote62, text),
    next: () => ({ text: "" }),
    first: "text",
    validation: { text: (value) => (value?.trim() ? undefined : "Write something") },
    initialValues: draftValues,
  });
  return (
    <Form
      enableDrafts
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Capture" icon={Icon.Plus} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea title="Text" placeholder="A thought for the quick note" enableMarkdown {...itemProps.text} />
    </Form>
  );
}
