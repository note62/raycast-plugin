import { Icon } from "@raycast/api";
import { NamedNotesWidget } from "../components/named-notes-widget.tsx";

export default function EditedNotes() {
  return (
    <NamedNotesWidget
      tool="list_recent_notes"
      icon={Icon.Clock}
      all={{ command: "recent-notes", title: "Show Recent Notes" }}
      emptyTitle="No recent notes"
      emptySubtitle="Edit a note in Note62"
    />
  );
}
