import { Icon, List } from "@raycast/api";
import { useState } from "react";
import { EmptyState } from "./components/empty-state.tsx";
import { noLinkAccessory, NoteActions } from "./components/note-actions.tsx";
import { useItems } from "./components/use-items.ts";
import { folderOf, snippetMarkdown } from "./lib/present.ts";
import { readSearch } from "./lib/shapes.ts";

export default function SearchNotes() {
  const [text, setText] = useState("");
  const query = text.trim();
  const { items, error, isLoading, pagination, reload } = useItems("search_notes", { query }, readSearch, query !== "");
  return (
    <List
      isLoading={query !== "" && isLoading}
      pagination={pagination}
      isShowingDetail={items.length > 0}
      onSearchTextChange={setText}
      searchBarPlaceholder="Search the names and the text of notes"
      throttle
    >
      <EmptyState
        error={query ? error : undefined}
        reload={reload}
        title={query ? "No Notes Found" : "Search Notes"}
        description={query ? undefined : "Type a word, or several words that the note has to contain."}
      />
      {items.map((hit) => (
        <List.Item
          key={hit.path}
          icon={Icon.BlankDocument}
          title={hit.title}
          accessories={noLinkAccessory(hit.link)}
          detail={
            <List.Item.Detail
              markdown={snippetMarkdown(hit.snippet)}
              metadata={
                <List.Item.Detail.Metadata>
                  <List.Item.Detail.Metadata.Label title="Folder" text={folderOf(hit.path) || "Vault"} />
                  {hit.attachment && <List.Item.Detail.Metadata.Label title="Found in" text={hit.attachment} />}
                </List.Item.Detail.Metadata>
              }
            />
          }
          actions={<NoteActions link={hit.link} reload={reload} />}
        />
      ))}
    </List>
  );
}
