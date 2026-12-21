import { StatusPill } from "@/components/ui/StatusPill";
import type { MessageChannel, MessageStatus } from "@/types/messages";

export function MessageStatusPill({ status }: { status: MessageStatus }) {
  if (status === "sent") return <StatusPill tone="ok">Sent</StatusPill>;
  if (status === "queued") return <StatusPill tone="warn">Queued</StatusPill>;
  return <StatusPill tone="danger">Failed</StatusPill>;
}

export const CHANNEL_LABEL: Record<MessageChannel, string> = {
  sms: "SMS",
  whatsapp: "WhatsApp",
};

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
