import { Action, ActionPanel, Form, Icon, type LaunchProps } from "@raycast/api";
import { useForm } from "@raycast/utils";
import { callNote62 } from "./components/call-note62.ts";
import { runWrite } from "./components/run-write.ts";
import { capture } from "./lib/writing.ts";

interface Values {
  text: string;
}

/** A text at the end of the quick note, to sort later. */
export default function QuickCapture({ draftValues }: LaunchProps<{ draftValues: Values }>) {
  const { handleSubmit, itemProps, reset, focus } = useForm<Values>({
    initialValues: draftValues,
    validation: { text: (value) => (value?.trim() ? undefined : "Write something") },
    onSubmit: async ({ text }) => {
      const titles = { failure: "The text was not saved", success: "Captured" };
      if (!(await runWrite("quick-capture", titles, () => capture(callNote62, text)))) return false;
      reset({ text: "" });
      focus("text");
      return true;
    },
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
