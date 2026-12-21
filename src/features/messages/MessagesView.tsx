"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { useAuth } from "@/features/auth/AuthProvider";
import { listMessages } from "@/lib/api/messages";
import { cn } from "@/lib/cn";
import { formatRs } from "@/lib/format";
import { MessageLog } from "./MessageLog";
import { MessageQueue } from "./MessageQueue";
import { TemplatesPanel } from "./TemplatesPanel";

type TabId = "log" | "queue" | "templates";

function Kpi({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string | number | undefined;
  note?: string;
  tone?: string;
}) {
  return (
    <Card className="p-3.5">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className={cn("mt-1 text-2xl font-bold tracking-tight", tone)}>
        {value ?? "–"}
      </div>
      {note && <div className="text-xs text-muted">{note}</div>}
    </Card>
  );
}

export function MessagesView() {
  const { session } = useAuth();
  // Assistants can send messages but cannot edit templates or see message costs (SRS §3, NFR-10).
  const isTeacher = session?.role === "teacher";
  const [tab, setTab] = useState<TabId>("log");

  // Totals for the whole log, ignoring the tab filters. Refreshed after any send or template change.
  const summary = useQuery({
    queryKey: ["messages", "summary"],
    queryFn: () =>
      listMessages({
        q: "",
        template: "",
        status: "",
        channel: "",
        page: 1,
        pageSize: 1,
      }),
  });
  const s = summary.data?.summary;
  const unsent = s ? s.queued + s.failed : 0;

  const tabs: { id: TabId; label: string }[] = [
    { id: "log", label: "Message log" },
    { id: "queue", label: s ? `Queue (${unsent})` : "Queue" },
    { id: "templates", label: "Templates" },
  ];

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-muted">
        Absence and fee alerts to guardians by SMS or WhatsApp, with the cost of
        every message.
      </p>

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Kpi label="Sent this month" value={s?.sentMonth} tone="text-ok" />
        <Kpi label="Queued" value={s?.queued} tone="text-warn" />
        <Kpi label="Failed" value={s?.failed} tone="text-danger" />
        {isTeacher && (
          <Kpi
            label="Cost this month"
            value={s && formatRs(s.costMonth)}
            note={
              s &&
              `SMS ${formatRs(s.rates.sms)} · WhatsApp ${formatRs(s.rates.whatsapp)} each`
            }
          />
        )}
      </section>

      <Card className="overflow-hidden">
        <Tabs label="Messages" tabs={tabs} value={tab} onChange={setTab} />
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "log" && <MessageLog isTeacher={isTeacher} />}
          {tab === "queue" && <MessageQueue />}
          {tab === "templates" && <TemplatesPanel canEdit={isTeacher} />}
        </div>
      </Card>
    </div>
  );
}
