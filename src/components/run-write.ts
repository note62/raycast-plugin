import { showToast, Toast } from "@raycast/api";
import { WAITING_MESSAGE, writeFailureMessage, type Saved } from "../lib/writing.ts";

interface Titles {
  failure: string;
  /** Only for a change that is saved; a proposal never says it is done. */
  success?: string;
}

/** The writes that run now, so that pressing twice does not write twice. */
const running = new Set<string>();

/**
 * Runs a write of an action and says how it ended. Returns false when nothing was sent or the write failed, so a form
 * keeps what the person typed.
 */
export async function runWrite(key: string, titles: Titles, write: () => Promise<Saved>): Promise<boolean> {
  if (running.has(key)) return false;
  running.add(key);
  try {
    if ((await write()) === "waiting") {
      // Not the style of success: nothing is saved yet.
      await showToast({ style: Toast.Style.Failure, title: "Waiting for Approval", message: WAITING_MESSAGE });
    } else if (titles.success) {
      await showToast({ style: Toast.Style.Success, title: titles.success });
    }
    return true;
  } catch (error) {
    await showToast({ style: Toast.Style.Failure, title: titles.failure, message: writeFailureMessage(error) });
    return false;
  } finally {
    running.delete(key);
  }
}
