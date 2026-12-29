import { Icon, List } from "@raycast/api";
import type { FailureKind } from "../lib/client.ts";
import { failureKind, failureText } from "../lib/failures.ts";
import { FailureActions } from "./failure-actions.tsx";

const ICONS: Partial<Record<FailureKind, Icon>> = {
  "not-running": Icon.Plug,
  "invalid-token": Icon.Key,
  "invalid-port": Icon.Gear,
  "no-vault": Icon.Folder,
  timeout: Icon.Clock,
};

interface Props {
  error?: Error;
  reload: () => void;
  /** Shown when nothing failed. */
  title: string;
  description?: string;
}

/** What a list shows instead of items: why there are none and what to do about it. */
export function EmptyState({ error, reload, title, description }: Props) {
  if (!error) return <List.EmptyView title={title} description={description} />;

  const failure = failureText(error);
  return (
    <List.EmptyView
      icon={ICONS[failureKind(error)] ?? Icon.Warning}
      title={failure.title}
      description={[error.message, failure.hint].filter(Boolean).join("\n")}
      actions={<FailureActions error={error} reload={reload} />}
    />
  );
}
