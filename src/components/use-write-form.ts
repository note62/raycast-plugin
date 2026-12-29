import type { Form } from "@raycast/api";
import { useForm } from "@raycast/utils";
import { useRef } from "react";
import { sameValues, type Saved } from "../lib/writing.ts";
import { runWrite } from "./run-write.ts";

interface WriteForm<Values extends Form.Values> {
  /** Names the write, so that it does not run twice at once. */
  name: string;
  failure: string;
  success: string;
  write: (values: Values) => Promise<Saved>;
  /** The form for the next item. */
  next: (sent: Values) => Values;
  /** The field to go on with. */
  first: keyof Values;
  validation: Parameters<typeof useForm<Values>>[0]["validation"];
  initialValues?: Partial<Values>;
}

/**
 * A form that writes one thing after another. It is cleared after a write, but never when the write failed or when
 * something was typed while it ran.
 */
export function useWriteForm<Values extends Form.Values>(form: WriteForm<Values>) {
  const latest = useRef<Partial<Values>>({});
  const { handleSubmit, itemProps, values, reset, focus } = useForm<Values>({
    initialValues: form.initialValues,
    validation: form.validation,
    onSubmit: async (sent) => {
      // Not `sent`: a field nobody touched is empty there and missing here.
      const before = latest.current;
      if (!(await runWrite(form.name, form, () => form.write(sent)))) return false;
      if (sameValues(before, latest.current)) {
        reset(form.next(sent));
        focus(form.first);
      }
      return true;
    },
  });
  latest.current = values;
  return { handleSubmit, itemProps };
}
