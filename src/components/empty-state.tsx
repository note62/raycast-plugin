import {
  Action,
  ActionPanel,
  getApplications,
  Icon,
  List,
  open,
  openExtensionPreferences,
  showToast,
  Toast,
} from "@raycast/api";
import { Note62Error, type FailureKind } from "../lib/client.ts";

const BUNDLE_IDS = ["com.note62.app", "com.note62.app.direct"];

const FAILURES: Record<FailureKind, { title: string; icon: Icon; hint: string }> = {
  "not-running": {
    title: "Note62 Is Not Running",
    icon: Icon.Plug,
    hint: "Open Note62 and check that its MCP server is on and has the port from the extension settings.",
  },
  "invalid-token": {
    title: "The Token Is Not Valid",
    icon: Icon.Key,
    hint: "Create a token for Raycast in the settings of Note62 and paste it in the extension settings.",
  },
  "invalid-port": { title: "The Port Is Not Valid", icon: Icon.Gear, hint: "The usual port is 47262." },
  "no-vault": { title: "No Vault Is Open", icon: Icon.Folder, hint: "Open a vault in Note62 and try again." },
  "unsupported-version": {
    title: "The Versions Do Not Match",
    icon: Icon.Warning,
    hint: "Update Note62 and this extension.",
  },
  "unknown-shape": {
    title: "Unknown Answer",
    icon: Icon.Warning,
    hint: "Check that the port belongs to Note62, and update Note62 and this extension.",
  },
  timeout: { title: "Note62 Did Not Answer in Time", icon: Icon.Clock, hint: "Try again in a moment." },
  refused: { title: "Note62 Refused the Request", icon: Icon.Warning, hint: "" },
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

  const kind = error instanceof Note62Error ? error.kind : "unknown-shape";
  const failure = FAILURES[kind];
  const tryAgain = <Action title="Try Again" icon={Icon.ArrowClockwise} onAction={reload} />;
  const openSettings = (
    <Action title="Open Extension Settings" icon={Icon.Gear} onAction={() => openExtensionPreferences()} />
  );
  const openApp = <Action title="Open Note62" icon={Icon.AppWindow} onAction={openNote62} />;
  const settingsFirst = kind === "invalid-token" || kind === "invalid-port";
  const appFirst = kind === "not-running" || kind === "no-vault";
  return (
    <List.EmptyView
      icon={failure.icon}
      title={failure.title}
      description={[error.message, failure.hint].filter(Boolean).join("\n")}
      actions={
        <ActionPanel>
          {settingsFirst && openSettings}
          {appFirst && openApp}
          {tryAgain}
          {!appFirst && openApp}
          {!settingsFirst && openSettings}
        </ActionPanel>
      }
    />
  );
}

async function openNote62() {
  const app = (await getApplications()).find(({ bundleId }) => bundleId && BUNDLE_IDS.includes(bundleId));
  if (app) await open(app.path);
  else await showToast({ style: Toast.Style.Failure, title: "Note62 is not installed on this Mac" });
}
