import { Note62Error, type FailureKind } from "./client.ts";

export interface FailureText {
  title: string;
  /** What to do about it. */
  hint: string;
}

const TEXTS: Record<FailureKind, FailureText> = {
  "not-running": {
    title: "Note62 Is Not Running",
    hint: "Open Note62 and check that its MCP server is on and has the port from the extension settings.",
  },
  "invalid-token": {
    title: "The Token Is Not Valid",
    hint: "Create a token for Raycast in the settings of Note62 and paste it in the extension settings.",
  },
  "invalid-port": { title: "The Port Is Not Valid", hint: "The usual port is 47262." },
  "no-vault": { title: "No Vault Is Open", hint: "Open a vault in Note62 and try again." },
  "unsupported-version": { title: "The Versions Do Not Match", hint: "Update Note62 and this extension." },
  "unknown-shape": {
    title: "Unknown Answer",
    hint: "Check that the port belongs to Note62, and update Note62 and this extension.",
  },
  timeout: { title: "Note62 Did Not Answer in Time", hint: "Try again in a moment." },
  refused: { title: "Note62 Refused the Request", hint: "" },
};

/** The same for a card, which can be a quarter of the window wide. */
const CARD_TEXTS: Record<FailureKind, FailureText> = {
  "not-running": { title: "Note62 is not running", hint: "Press Enter to open it" },
  "invalid-token": { title: "Token not valid", hint: "Press Enter to change it" },
  "invalid-port": { title: "Port not valid", hint: "Press Enter to change it" },
  "no-vault": { title: "No vault is open", hint: "Press Enter to open Note62" },
  "unsupported-version": { title: "Versions do not match", hint: "Update Note62 and the extension" },
  "unknown-shape": { title: "Unknown answer", hint: "Update Note62 and the extension" },
  timeout: { title: "No answer in time", hint: "Press Enter to try again" },
  refused: { title: "Request refused", hint: "Press Enter to try again" },
};

/** Note62 does not say that the permission is missing: it leaves the journals out. */
export const JOURNALS_HINT =
  'A journal is missing? In the settings of Note62, under Agent, turn on "Journals: Names and New Entries" for Raycast.';

export function failureKind(error: Error): FailureKind {
  return error instanceof Note62Error ? error.kind : "unknown-shape";
}

export function failureText(error: Error): FailureText {
  return TEXTS[failureKind(error)];
}

/**
 * The text for a widget. It never has the message of the error: Raycast keeps the last card on the disk, and a message
 * of Note62 can name a note.
 */
export function cardFailureText(error: Error): FailureText {
  return CARD_TEXTS[failureKind(error)];
}
