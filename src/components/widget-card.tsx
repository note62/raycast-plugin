import { Action, ActionPanel, Icon, launchCommand, LaunchType, open, Widget } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { cardFailureText } from "../lib/failures.ts";
import { callNote62 } from "./call-note62.ts";
import { FailureActions } from "./failure-actions.tsx";

/** The most items a card takes. */
export const CARD_LIMIT = 12;

/** The command with everything a card shows only a part of. */
export interface FullView {
  command: string;
  title: string;
}

/**
 * What a card shows, read once when Raycast runs the widget. A failure drops the content, so the card that Raycast
 * keeps on the disk never has notes Note62 no longer gives.
 */
export function useCard<T>(tool: string, args: Record<string, unknown>, read: (structuredContent: unknown) => T) {
  const { data, error, isLoading, revalidate } = usePromise(() => callNote62(tool, args, read), [], {
    onError: () => {},
  });
  return { data: error ? undefined : data, error, isLoading, reload: async () => void (await revalidate()) };
}

/** The text of a card without items: nothing to show, or why there is nothing. */
export function CardEmptyState({ error, title, subtitle }: { error?: Error; title: string; subtitle?: string }) {
  const failure = error && cardFailureText(error);
  return <Widget.EmptyState title={failure?.title ?? title} subtitle={failure ? failure.hint : subtitle} />;
}

/** The actions of the whole card. */
export function CardActions({ error, reload, all }: { error?: Error; reload: () => void; all: FullView }) {
  if (error) return <FailureActions error={error} reload={reload} />;
  return (
    <ActionPanel>
      <OpenAll all={all} />
      <Action title="Reload" icon={Icon.ArrowClockwise} onAction={reload} />
    </ActionPanel>
  );
}

/** The actions of one item: a click opens its note. Without a link the click falls to the card. */
export function itemActions(link: string | undefined, all: FullView) {
  if (!link) return undefined;
  return (
    <ActionPanel>
      <Action title="Open in Note62" icon={Icon.AppWindow} onAction={() => open(link)} />
      <OpenAll all={all} />
    </ActionPanel>
  );
}

export function OpenAll({ all }: { all: FullView }) {
  return (
    <Action
      title={all.title}
      icon={Icon.List}
      onAction={() => launchCommand({ name: all.command, type: LaunchType.UserInitiated })}
    />
  );
}
