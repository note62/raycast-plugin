import { Icon } from "@raycast/api";
import { NamedNotes } from "./components/named-notes.tsx";

export default function Favorites() {
  return <NamedNotes tool="list_favorites" icon={Icon.Star} placeholder="Filter favorites" emptyTitle="No Favorites" />;
}
