import type { TemplateKey } from "@/types/messages";

export const TEMPLATE_NAME: Record<TemplateKey, string> = {
  absence: "Absence alert",
  fee_reminder: "Fee reminder",
  access_locked: "Access locked: payment overdue",
  new_material: "New material published",
  quiz_available: "Quiz available",
};
export const TEMPLATE_KEYS = Object.keys(TEMPLATE_NAME) as TemplateKey[];

export const MAX_BODY = 320;

/** Placeholders a template may use. */
export const TEMPLATE_VARS = [
  "guardian",
  "student",
  "class",
  "date",
  "month",
  "amount",
] as const;

/** Used for the live preview while editing a template. */
export const SAMPLE_VARS: Record<string, string> = {
  guardian: "Mrs. Perera",
  student: "Kavindu Perera",
  class: "Grade 9 Maths",
  date: "16 Dec 2026",
  month: "December 2026",
  amount: "Rs. 3,000",
};

export function renderTemplate(body: string, vars: Record<string, string>) {
  return body.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
}