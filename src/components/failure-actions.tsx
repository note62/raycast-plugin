import {
  Action,
  ActionPanel,
  getApplications,
  Icon,
  open,
  openExtensionPreferences,
  showToast,
  Toast,
} from "@raycast/api";
import { failureKind } from "../lib/failures.ts";

const BUNDLE_IDS = ["com.note62.app", "com.note62.app.direct"];

/**
 * What to do about a failure, or about a list that Note62 leaves empty; the most fitting action first. The same in a
 * command and in a widget.
 */
export function FailureActions({ error, reload }: { error?: Error; reload: () => void }) {
  const kind = error && failureKind(error);
  const openSettings = (
    <Action title="Open Extension Settings" icon={Icon.Gear} onAction={() => openExtensionPreferences()} />
  );
  const openApp = <Action title="Open Note62" icon={Icon.AppWindow} onAction={openNote62} />;
  const settingsFirst = kind === "invalid-token" || kind === "invalid-port";
  const appFirst = kind === "not-running" || kind === "no-vault";
  return (
    <ActionPanel>
      {settingsFirst && openSettings}
      {appFirst && openApp}
      <Action title="Try Again" icon={Icon.ArrowClockwise} onAction={reload} />
      {!appFirst && openApp}
      {!settingsFirst && openSettings}
    </ActionPanel>
  );
}

async function openNote62() {
  const app = (await getApplications()).find(({ bundleId }) => bundleId && BUNDLE_IDS.includes(bundleId));
  if (app) await open(app.path);
  else await showToast({ style: Toast.Style.Failure, title: "Note62 is not installed on this Mac" });
}
