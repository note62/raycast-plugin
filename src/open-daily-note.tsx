import { open, showHUD, showToast, Toast } from "@raycast/api";
import { callNote62 } from "./components/call-note62.ts";
import { openDailyNote, WAITING_MESSAGE, writeFailureMessage } from "./lib/writing.ts";

/** Opens the note of today, and makes it first when there is none. */
export default async function OpenDailyNote() {
  try {
    const { saved, note } = await openDailyNote(callNote62);
    if (saved === "waiting") await showHUD(WAITING_MESSAGE);
    else if (note.link) await open(note.link);
    else await showHUD("The daily note exists, but Note62 gives no link to open it");
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: "The daily note was not opened",
      message: writeFailureMessage(error),
    });
  }
}
