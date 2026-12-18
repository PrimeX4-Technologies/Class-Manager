import type { AttendanceSheet, MarkInput } from "@/types";
import { api } from "./client";

export const getSheet = (classId: string, date: string) =>
  api<AttendanceSheet>(
    `/api/attendance?${new URLSearchParams({ class: classId, date })}`,
  );
export const markAttendance = (input: MarkInput) =>
  api<AttendanceSheet>("/api/attendance/mark", {
    method: "POST",
    body: JSON.stringify(input),
  });
export const markAllPresent = (classId: string, date: string) =>
  api<AttendanceSheet>("/api/attendance/mark-all", {
    method: "POST",
    body: JSON.stringify({ classId, date }),
  });
