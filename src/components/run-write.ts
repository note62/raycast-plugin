import { showToast, Toast } from "@raycast/api";
import { writeFailureMessage } from "../lib/writing.ts";

/**
 * Runs a write of an action. A failure is shown as a toast, and the card is read again in any case, so it shows what
 * is really saved.
 */
export async function runWrite(failureTitle: string, write: () => Promise<void>, reload: () => Promise<void>) {
  try {
    await write();
  } catch (error) {
    await showToast({ style: Toast.Style.Failure, title: failureTitle, message: writeFailureMessage(error) });
  }
  await reload();
}
