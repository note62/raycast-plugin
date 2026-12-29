import { Action, ActionPanel, Form, Icon, List } from "@raycast/api";
import { useForm } from "@raycast/utils";
import { useRef } from "react";
import { callNote62 } from "./components/call-note62.ts";
import { EmptyState } from "./components/empty-state.tsx";
import { runWrite } from "./components/run-write.ts";
import { useItems } from "./components/use-items.ts";
import { readJournals } from "./lib/shapes.ts";
import { addJournalEntry, localDay, sameValues } from "./lib/writing.ts";

interface Values {
  journal: string;
  text: string;
  date: Date | null;
}

/**
 * A new entry of a journal. There are no Raycast drafts here: an entry of a locked journal is stored encrypted, and a
 * draft would keep it readable on the disk.
 */
export default function NewJournalEntry() {
  const { items, error, isLoading, reload } = useItems("list_journals", {}, readJournals);
  const latest = useRef<Values>(undefined);
  const { handleSubmit, itemProps, values, reset, focus } = useForm<Values>({
    validation: {
      journal: (value) => (value ? undefined : "Choose a journal"),
      text: (value) => (value?.trim() ? undefined : "Write the entry"),
    },
    onSubmit: async (sent) => {
      const entry = { journal: sent.journal, text: sent.text, date: sent.date ? localDay(sent.date) : undefined };
      const titles = { failure: "The entry was not saved", success: "Entry Saved" };
      if (!(await runWrite("new-journal-entry", titles, () => addJournalEntry(callNote62, entry)))) return false;
      // Something typed while the write ran stays.
      if (latest.current && sameValues(sent, latest.current)) {
        reset({ journal: sent.journal, text: "", date: null });
        focus("text");
      }
      return true;
    },
  });
  latest.current = values;
  if (error)
    return (
      <List>
        <EmptyState error={error} reload={reload} title="No Journals" />
      </List>
    );
  return (
    <Form
      isLoading={isLoading}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save Entry" icon={Icon.Plus} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Dropdown title="Journal" {...itemProps.journal}>
        {items.map((journal) => (
          <Form.Dropdown.Item key={journal.id} value={journal.id} title={journal.name} />
        ))}
      </Form.Dropdown>
      <Form.TextArea title="Entry" placeholder="What happened" enableMarkdown {...itemProps.text} />
      <Form.DatePicker title="Day" type={Form.DatePicker.Type.Date} {...itemProps.date} />
    </Form>
  );
}
