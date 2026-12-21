import type {
  MessageList,
  MessageLogItem,
  MessageQuery,
  MessageTemplate,
  TemplateKey,
  TemplatePatch,
} from "@/types/messages";
import { api } from "./client";

export const listMessages = (p: MessageQuery) => {
  const qs = new URLSearchParams({
    page: String(p.page),
    pageSize: String(p.pageSize),
  });
  if (p.q) qs.set("q", p.q);
  if (p.template) qs.set("template", p.template);
  if (p.status) qs.set("status", p.status);
  if (p.channel) qs.set("channel", p.channel);
  return api<MessageList>(`/api/messages?${qs}`);
};

/** Send specific queued/failed messages, or everything unsent. */
export const sendMessages = (input: { ids: string[] } | { all: true }) =>
  api<{ sent: number; skipped: number }>("/api/messages/send", {
    method: "POST",
    body: JSON.stringify(input),
  });

/** Sends the "Fee reminder" template to the student's guardian right away. */
export const remindStudent = (input: { studentId: string; month?: string }) =>
  api<MessageLogItem>("/api/messages/remind", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const listTemplates = () =>
  api<{ items: MessageTemplate[] }>("/api/messages/templates");
export const updateTemplate = (key: TemplateKey, patch: TemplatePatch) =>
  api<MessageTemplate>(`/api/messages/templates/${key}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });