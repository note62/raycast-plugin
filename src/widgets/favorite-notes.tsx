import { Icon } from "@raycast/api";
import { NamedNotesWidget } from "../components/named-notes-widget.tsx";

export default function FavoriteNotes() {
  return (
    <NamedNotesWidget
      tool="list_favorites"
      icon={Icon.Star}
      all={{ command: "favorites", title: "Show All Favorites" }}
      emptyTitle="No favorites"
      emptySubtitle="Add some in Note62"
    />
  );
}
