import type { PillTone } from "@/components/ui/StatusPill";

// MOCK DATA. Replace with API calls when the backend is ready.
export const TODAY = "Wednesday, 16 Dec 2026";

export interface ClassSession {
  id: string;
  classId: string; // slug, links to /attendance?class=
  name: string;
  time: string;
  room: string;
  students: number;
  status: "Marked" | "In progress" | "Upcoming";
}

export const SESSIONS: ClassSession[] = [
  {
    id: "c1",
    classId: "grade-9-maths",
    name: "Grade 9 Maths",
    time: "2:30–3:45 PM",
    room: "Hall A",
    students: 32,
    status: "Marked",
  },
  {
    id: "c2",
    classId: "grade-10-maths",
    name: "Grade 10 Maths",
    time: "4:00–5:30 PM",
    room: "Hall A",
    students: 36,
    status: "Marked",
  },
  {
    id: "c3",
    classId: "grade-11-maths",
    name: "Grade 11 Maths",
    time: "5:45–7:15 PM",
    room: "Hall B",
    students: 28,
    status: "In progress",
  },
  {
    id: "c4",
    classId: "grade-10-science",
    name: "Grade 10 Science",
    time: "7:30–9:00 PM",
    room: "Lab 1",
    students: 32,
    status: "Upcoming",
  },
];

export const SESSION_TONE: Record<ClassSession["status"], PillTone> = {
  Marked: "ok",
  "In progress": "warn",
  Upcoming: "neutral",
};

export const KPIS = {
  activeStudents: { value: "112", note: "128 total enrolled" },
  feesOverdue: { value: "Rs. 48,500", note: "14 students overdue" },
  attendance: { value: "91%", note: "62 of 68 present · 2 classes marked" },
  pending: { value: "3", note: "Awaiting teacher review" },
};

export const PENDING = [
  {
    id: "p1",
    name: "Ravindu Jayasuriya",
    detail: "Grade 9 Maths · OTP verified",
  },
  {
    id: "p2",
    name: "Tharushi Silva",
    detail: "Grade 10 Science · OTP verified",
  },
];

export const OVERDUE = [
  {
    id: "o1",
    name: "Amaya Mendis",
    amount: "Rs. 3,500",
    days: 8,
    access: "locked" as const,
  },
  {
    id: "o2",
    name: "Dineth Wickramasinghe",
    amount: "Rs. 3,000",
    days: 11,
    access: "locked" as const,
  },
  {
    id: "o3",
    name: "Hiruni Perera",
    amount: "Rs. 3,000",
    days: 3,
    access: "grace" as const,
    graceLeft: 4,
  },
];

export const ALERTS = [
  {
    id: "a1",
    title: "3 absence alerts queued",
    detail: "Grade 11 Maths · 5:45 PM",
    action: "Send",
  },
  {
    id: "a2",
    title: "1 failed SMS delivery",
    detail: "+94 71 482 9310 · Unreachable",
    action: "Retry",
  },
];

export const ATTENTION_TOTAL = 21;
export const LOCKED_TODAY = 2;
