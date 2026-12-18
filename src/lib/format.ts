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
