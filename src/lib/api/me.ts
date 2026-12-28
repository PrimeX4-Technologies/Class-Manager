import type { MyFee, MyProfile, MySession } from "@/types/student";
import { api } from "./client";

/** Step 1 of student login (FR-S1): sends a code to the guardian's phone. */
export const requestStudentOtp = (studentId: string) =>
  api<{ phoneMask: string }>("/api/auth/student/otp", {
    method: "POST",
    body: JSON.stringify({ studentId }),
  });

/** Step 2: checks the code and returns who signed in. */
export const verifyStudentOtp = (input: { studentId: string; code: string }) =>
  api<{ name: string; studentId: string }>("/api/auth/student/verify", {
    method: "POST",
    body: JSON.stringify(input),
  });

/** MOCK: the id is sent as a query because there is no real session yet. The real API reads it from the session. */
export const getMe = (studentId: string) =>
  api<MyProfile>(`/api/me?${new URLSearchParams({ studentId })}`);

export const getMyFees = (studentId: string) =>
  api<{ items: MyFee[] }>(`/api/me/fees?${new URLSearchParams({ studentId })}`);

export const getMyAttendance = (studentId: string) =>
  api<{ items: MySession[] }>(
    `/api/me/attendance?${new URLSearchParams({ studentId })}`,
  );
