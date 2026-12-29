"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/StatusPill";
import { Switch } from "@/components/ui/Switch";
import { useClassOptions } from "@/features/classes/useClasses";
import { listTemplates, updateTemplate } from "@/lib/api/messages";
import type { MessageTemplate, TemplateKey } from "@/types/messages";
import { TemplateModal } from "./TemplateModal";

/** Enable or disable templates globally or per class (FR-M6). Teachers edit; assistants can only view. */
export function TemplatesPanel({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const classNames = new Map(useClassOptions().map((c) => [c.value, c.label]));
  const [editing, setEditing] = useState<MessageTemplate | null>(null);

  const query = useQuery({
    queryKey: ["messages", "templates"],
    queryFn: listTemplates,
  });
  const toggle = useMutation({
    meta: {
      success: (_data, v) =>
        (v as { enabled: boolean }).enabled
          ? "Template turned on."
          : "Template turned off.",
    },
    mutationFn: ({ key, enabled }: { key: TemplateKey; enabled: boolean }) =>
      updateTemplate(key, { enabled }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["messages"] }),
  });

  if (query.isPending)
    return (
      <div
        aria-busy="true"
        className="m-4 h-40 animate-pulse rounded-lg bg-hover"
      />
    );
  if (query.isError)
    return (
      <div role="alert" className="p-8 text-center">
        <p className="font-semibold">Could not load templates.</p>
        <Button className="mt-3" onClick={() => query.refetch()}>
          Retry
        </Button>
      </div>
    );

  return (
    <>
      {!canEdit && (
        <p className="border-b border-line bg-hover px-4 py-2.5 text-[13px] text-muted">
          Only the teacher can change templates.
        </p>
      )}
      {toggle.isError && (
        <p
          role="alert"
          className="m-3 rounded-lg bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger"
        >
          Could not update the template. Please try again.
        </p>
      )}
      <ul>
        {query.data.items.map((t) => (
          <li
            key={t.key}
            className="flex flex-wrap items-start gap-x-4 gap-y-3 border-b border-line px-4 py-3.5 last:border-b-0"
          >
            <div className="min-w-0 flex-1 basis-64">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="text-[13.5px] font-semibold">{t.name}</h3>
                <StatusPill tone={t.enabled ? "ok" : "neutral"}>
                  {t.enabled ? "On" : "Off"}
                </StatusPill>
              </div>
              <p className="text-xs text-muted">{t.description}</p>
              <p className="mt-1.5 rounded-lg bg-hover px-3 py-2 text-[13px]">
                {t.body}
              </p>
              {t.disabledClasses.length > 0 && (
                <p className="mt-1.5 text-xs text-warn">
                  Off for:{" "}
                  {t.disabledClasses
                    .map((id) => classNames.get(id) ?? id)
                    .join(", ")}
                </p>
              )}
              {!t.defaultOn && (
                <p className="mt-1 text-xs text-muted">
                  Optional. Off until you turn it on.
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={t.enabled}
                label={`${t.name}: ${t.enabled ? "on" : "off"}`}
                disabled={!canEdit || toggle.isPending}
                onChange={(enabled) => toggle.mutate({ key: t.key, enabled })}
              />
              {canEdit && (
                <Button
                  size="sm"
                  aria-label={`Edit ${t.name}`}
                  onClick={() => setEditing(t)}
                >
                  <Pencil size={14} aria-hidden /> Edit
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <TemplateModal tpl={editing} onClose={() => setEditing(null)} />
    </>
  );
}
