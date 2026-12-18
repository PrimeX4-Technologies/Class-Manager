import type { Weekday } from "@/types";

/** MOCK "today". Replace with the real current date once the backend exists. */
export const TODAY_ISO = "2026-12-16";

const NAMES: Weekday[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const isValidDate = (iso: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso) &&
  !Number.isNaN(Date.parse(`${iso}T00:00:00Z`));

export function weekdayOf(iso: string): Weekday {
  return NAMES[new Date(`${iso}T00:00:00Z`).getUTCDay()];
}

const LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export const longWeekday = (iso: string) =>
  LONG[new Date(`${iso}T00:00:00Z`).getUTCDay()];

/** MOCK. The month currently being billed. */
export const CURRENT_MONTH = "2026-12";
/** Months that can be viewed on the Fees page (newest first). */
export const FEE_MONTHS = ["2026-12", "2026-11", "2026-10"];

export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
