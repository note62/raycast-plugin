import { Action, ActionPanel, Icon, Keyboard, type List } from "@raycast/api";

interface Props {
  link?: string;
  reload: () => void;
}

/** The actions of an item that belongs to a note. Without a link there is nothing to open. */
export function NoteActions({ link, reload }: Props) {
  return (
    <ActionPanel>
      {link && <Action.Open title="Open in Note62" icon={Icon.AppWindow} target={link} />}
      <Action title="Reload" icon={Icon.ArrowClockwise} shortcut={Keyboard.Shortcut.Common.Refresh} onAction={reload} />
    </ActionPanel>
  );
}

/** Says why a note cannot be opened from here. */
export function noLinkAccessory(link?: string): List.Item.Accessory[] {
  if (link) return [];
  return [{ icon: Icon.Info, tooltip: "No link yet: Note62 gives the note an ID with its next change" }];
}
