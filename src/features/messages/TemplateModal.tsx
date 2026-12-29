"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { useClassOptions } from "@/features/classes/useClasses";
import { updateTemplate } from "@/lib/api/messages";
import {
  MAX_BODY,
  SAMPLE_VARS,
  TEMPLATE_VARS,
  renderTemplate,
} from "@/lib/messages";
import type { MessageTemplate } from "@/types/messages";

const ERRORS: Record<string, string> = {
  body_required: "Enter the message text.",
  body_too_long: `Keep the message to ${MAX_BODY} characters or fewer.`,
};

function Flow({ tpl, onClose }: { tpl: MessageTemplate; onClose: () => void }) {
  const qc = useQueryClient();
  const classes = useClassOptions();
  const [body, setBody] = useState(tpl.body);
  const [off, setOff] = useState<string[]>(tpl.disabledClasses);
  const [error, setError] = useState("");

  const save = useMutation({
    meta: { success: "Template saved." },
    mutationFn: () =>
      updateTemplate(tpl.key, { body: body.trim(), disabledClasses: off }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["messages"] });
      onClose();
    },
    onError: (e) =>
      setError(
        ERRORS[e.message] ?? `Could not save (${e.message}). Please try again.`,
      ),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return setError(ERRORS.body_required);
    if (body.trim().length > MAX_BODY) return setError(ERRORS.body_too_long);
    setError("");
    save.mutate();
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ModalHeader
        title="Edit template"
        description={tpl.name}
        onClose={onClose}
      />
      <ModalBody>
        <Field
          label="Message text"
          htmlFor="tpl-body"
          hint={`Placeholders: ${TEMPLATE_VARS.map((v) => `{${v}}`).join(" ")}`}
        >
          <textarea
            id="tpl-body"
            rows={5}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setError("");
            }}
            className={`${inputClass} py-2`}
          />
          <p className="mt-1 text-right text-xs text-muted">
            {body.length}/{MAX_BODY}
          </p>
        </Field>

        <div>
          <div className="mb-1.5 text-[13px] font-semibold">Preview</div>
          <p className="rounded-lg bg-hover px-3 py-2 text-[13px]">
            {renderTemplate(body, SAMPLE_VARS)}
          </p>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold">
            Turn off for these classes
          </legend>
          {classes.length === 0 ? (
            <p className="text-xs text-muted">No classes yet.</p>
          ) : (
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {classes.map((c) => (
                <label
                  key={c.value}
                  className="flex items-center gap-1.5 text-[13px]"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-brand"
                    checked={off.includes(c.value)}
                    onChange={() =>
                      setOff((cur) =>
                        cur.includes(c.value)
                          ? cur.filter((x) => x !== c.value)
                          : [...cur, c.value],
                      )
                    }
                  />
                  {c.label}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {error}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </ModalFooter>
    </form>
  );
}

export function TemplateModal({
  tpl,
  onClose,
}: {
  tpl: MessageTemplate | null;
  onClose: () => void;
}) {
  return (
    <Modal open={!!tpl} onClose={onClose} label="Edit template">
      {tpl && <Flow tpl={tpl} onClose={onClose} />}
    </Modal>
  );
}
