import { callNote62 } from "../components/call-note62.ts";
import { listJournals } from "../lib/ai.ts";

/** Lists the journals by name. The entries of an `open` one can be found with search-notes. */
export default function tool() {
  return listJournals(callNote62);
}
