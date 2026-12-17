// MOCK DATA for the Record payment form (Add student now uses the API). Replace with API calls.
import { CLASSES } from "@/lib/classes";

export const CLASS_OPTIONS = CLASSES.map((c) => ({
  value: c.id,
  label: c.name,
}));

/** Used for the non-blocking duplicate warning (FR-C3). */
export const EXISTING_STUDENTS = [
  "Kavindu Perera",
  "Shenali Fernando",
  "Amaya Mendis",
];

export const DUES = [
  { id: "s1", name: "Amaya Mendis", className: "Grade 11 Maths", fee: 3500 },
  {
    id: "s2",
    name: "Dineth Wickramasinghe",
    className: "Grade 10 Maths",
    fee: 3000,
  },
  { id: "s3", name: "Hiruni Perera", className: "Grade 10 Science", fee: 3000 },
  {
    id: "s4",
    name: "Shenali Fernando",
    className: "Grade 10 Maths",
    fee: 3000,
  },
];

export const MONTH_OPTIONS = [
  "December 2026",
  "November 2026",
  "October 2026",
].map((m) => ({ value: m, label: m }));
export const METHOD_OPTIONS = [
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank transfer" },
  { value: "online", label: "Online payment" },
];
