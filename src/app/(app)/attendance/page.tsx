import type { Metadata } from "next";
import { Suspense } from "react";
import { AttendanceView } from "@/features/attendance/AttendanceView";

export const metadata: Metadata = { title: "Attendance" };

export default function Page() {
  // useSearchParams (used for ?class= and ?date= from the dashboard) needs a Suspense boundary.
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="h-40 animate-pulse rounded-xl border border-line bg-surface"
        />
      }
    >
      <AttendanceView />
    </Suspense>
  );
}
