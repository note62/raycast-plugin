import { Icon, Widget } from "@raycast/api";
import { readRecentNotes } from "../lib/shapes.ts";
import { callNote62 } from "./call-note62.ts";
import { CARD_LIMIT, CardActions, CardEmptyState, itemActions, useCard, type FullView } from "./widget-card.tsx";

interface Props {
  tool: "list_recent_notes" | "list_favorites";
  icon: Icon;
  all: FullView;
  emptyTitle: string;
  emptySubtitle: string;
}

/** Recent notes and favorites: rows with only the name, which is what fits a narrow card. */
export function NamedNotesWidget({ tool, icon, all, emptyTitle, emptySubtitle }: Props) {
  const { data, error, isLoading, reload } = useCard(() => callNote62(tool, { limit: CARD_LIMIT }, readRecentNotes));
  return (
    <Widget.List
      isLoading={isLoading}
      layout={Widget.List.Layout.Rows}
      actions={<CardActions error={error} reload={reload} all={all} />}
    >
      <CardEmptyState error={error} title={emptyTitle} subtitle={emptySubtitle} />
      {data?.items.map((note) => (
        <Widget.List.Item
          key={note.path}
          id={note.path}
          icon={note.kind === "file" ? Icon.Document : icon}
          title={note.name}
          actions={itemActions(note.link, all)}
        />
      ))}
    </Widget.List>
  );
}
