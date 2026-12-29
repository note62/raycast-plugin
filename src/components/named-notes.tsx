import { Icon, List } from "@raycast/api";
import { folderOf } from "../lib/present.ts";
import { readRecentNotes } from "../lib/shapes.ts";
import { EmptyState } from "./empty-state.tsx";
import { noLinkAccessory, NoteActions } from "./note-actions.tsx";
import { useItems } from "./use-items.ts";

interface Props {
  tool: "list_recent_notes" | "list_favorites";
  icon: Icon;
  placeholder: string;
  emptyTitle: string;
}

/** Recent notes and favorites: the same list in the order of the app. */
export function NamedNotes({ tool, icon, placeholder, emptyTitle }: Props) {
  const { items, error, isLoading, pagination, reload } = useItems(tool, {}, readRecentNotes);
  return (
    <List isLoading={isLoading} pagination={pagination} searchBarPlaceholder={placeholder}>
      <EmptyState error={error} reload={reload} title={emptyTitle} />
      {items.map((note) => (
        <List.Item
          key={note.path}
          icon={note.kind === "file" ? Icon.Document : icon}
          title={note.name}
          subtitle={folderOf(note.path)}
          keywords={[note.title]}
          accessories={[
            ...(note.kind === "file" ? [{ tag: "File" }] : noLinkAccessory(note.link)),
            ...modifiedAccessory(note.modified),
          ]}
          actions={<NoteActions link={note.link} reload={reload} />}
        />
      ))}
    </List>
  );
}

function modifiedAccessory(modified?: string): List.Item.Accessory[] {
  const date = new Date(modified ?? "");
  return Number.isNaN(date.getTime()) ? [] : [{ date, tooltip: `Changed ${date.toLocaleString()}` }];
}
