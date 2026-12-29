import { Action, ActionPanel, Icon, open, Widget } from "@raycast/api";
import { callNote62 } from "../components/call-note62.ts";
import { FailureActions } from "../components/failure-actions.tsx";
import { runWrite } from "../components/run-write.ts";
import { useCard } from "../components/widget-card.tsx";
import { dailyNoteCard } from "../lib/present.ts";
import { readDailyNote } from "../lib/shapes.ts";
import { DAILY_NOTE_ARGUMENTS, openDailyNote } from "../lib/writing.ts";

/** Whether the note of today exists. A click opens it, or creates it and opens it. */
export default function DailyNote() {
  const { data, error, isLoading, reload } = useCard(() =>
    callNote62("get_daily_note", DAILY_NOTE_ARGUMENTS, readDailyNote),
  );
  const card = dailyNoteCard(data, error);

  const create = async () => {
    await runWrite("daily-note", { failure: "The daily note was not created" }, async () => {
      const { saved, note } = await openDailyNote(callNote62);
      if (saved === "saved" && note.link) await open(note.link);
      return saved;
    });
    await reload();
  };

  const link = data?.link;
  return (
    <Widget.Status
      isLoading={isLoading}
      title={card.title}
      subtitle={card.subtitle}
      actions={
        error ? (
          <FailureActions error={error} reload={reload} />
        ) : (
          <ActionPanel>
            {link && <Action title="Open in Note62" icon={Icon.AppWindow} onAction={() => open(link)} />}
            {data && !data.exists && <Action title="Create Daily Note" icon={Icon.Plus} onAction={create} />}
            <Action title="Reload" icon={Icon.ArrowClockwise} onAction={reload} />
          </ActionPanel>
        )
      }
    />
  );
}
