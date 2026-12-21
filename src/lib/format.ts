/** "16:00" -> { h: 4, m: "00", ap: "PM" } */
function parts(t: string) {
  const [h, m] = t.split(":");
  const n = Number(h);
  return { h: n % 12 === 0 ? 12 : n % 12, m, ap: n >= 12 ? "PM" : "AM" };
}

/** "16:00","17:30" -> "4:00–5:30 PM" */
export function formatTimeRange(start: string, end: string) {
  const a = parts(start);
  const b = parts(end);
  return a.ap === b.ap
    ? `${a.h}:${a.m}–${b.h}:${b.m} ${b.ap}`
    : `${a.h}:${a.m} ${a.ap}–${b.h}:${b.m} ${b.ap}`;
}

export const formatRs = (n: number) => `Rs. ${n.toLocaleString("en-LK")}`;

const MON = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTH_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-12-08" -> "8 Dec 2026" */
export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MON[m - 1]} ${y}`;
}
/** "2026-12-08" -> "8 Dec" */
export function formatShortDate(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MON[m - 1]}`;
}
/** "2026-12" -> "December 2026" */
export function formatMonth(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTH_LONG[m - 1]} ${y}`;
}

/** 3000 -> "3,000.00" (receipts show cents) */
export const formatAmount = (n: number) =>
  n.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
