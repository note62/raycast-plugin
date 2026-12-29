import { Icon } from "@raycast/api";
import { NamedNotes } from "./components/named-notes.tsx";

export default function RecentNotes() {
  return (
    <NamedNotes
      tool="list_recent_notes"
      icon={Icon.Clock}
      placeholder="Filter recent notes"
      emptyTitle="No Recent Notes"
    />
  );
}
