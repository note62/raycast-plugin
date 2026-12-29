import { Action, ActionPanel, Form, Icon, List } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { callNote62 } from "./components/call-note62.ts";
import { EmptyState } from "./components/empty-state.tsx";
import { FailureActions } from "./components/failure-actions.tsx";
import { useWriteForm } from "./components/use-write-form.ts";
import { JOURNALS_HINT } from "./lib/failures.ts";
import { readAllPages } from "./lib/pages.ts";
import { readJournals } from "./lib/shapes.ts";
import { addJournalEntry, localDay } from "./lib/writing.ts";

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
  const { data, error, isLoading, revalidate } = usePromise(
    () => readAllPages(callNote62, "list_journals", readJournals),
    [],
    // The failure is shown instead of the form.
    { onError: () => {} },
  );
  const { handleSubmit, itemProps } = useWriteForm<Values>({
    name: "new-journal-entry",
    failure: "The entry was not saved",
    success: "Entry Saved",
    write: ({ journal, text, date }) =>
      addJournalEntry(callNote62, { journal, text, date: date ? localDay(date) : undefined }),
    next: ({ journal }) => ({ journal, text: "", date: null }),
    first: "text",
    validation: {
      journal: (value) => (value ? undefined : "Choose a journal"),
      text: (value) => (value?.trim() ? undefined : "Write the entry"),
    },
  });

  if (error || data?.length === 0) {
    const reload = () => void revalidate();
    return (
      <List isLoading={isLoading}>
        {error ? (
          <EmptyState error={error} reload={reload} title="" />
        ) : (
          <List.EmptyView
            icon={Icon.Book}
            title="No Journals"
            description={JOURNALS_HINT}
            actions={<FailureActions reload={reload} />}
          />
        )}
      </List>
    );
  }
  return (
    <Form
      isLoading={isLoading}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save Entry" icon={Icon.Plus} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Dropdown title="Journal" info={JOURNALS_HINT} {...itemProps.journal}>
        {data?.map(({ id, name }) => (
          <Form.Dropdown.Item key={id} value={id} title={name} />
        ))}
      </Form.Dropdown>
      <Form.TextArea title="Entry" placeholder="What happened" enableMarkdown {...itemProps.text} />
      <Form.DatePicker title="Day" info="Today when left empty" type={Form.DatePicker.Type.Date} {...itemProps.date} />
    </Form>
  );
}
