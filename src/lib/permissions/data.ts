import type {
  Feature,
  PermissionMap,
  PermissionStore,
  StaffUser,
} from "./types";

// MOCK DATA. Features, roles and users will come from the API.
const f = (
  key: string,
  name: string,
  description: string,
  group: Feature["group"],
  actions: string,
): Feature => ({
  key,
  name,
  description,
  group,
  actions: actions.split(",") as Feature["actions"],
});

export const INITIAL_FEATURES: Feature[] = [
  f(
    "roster",
    "Student roster",
    "List, search, filter",
    "Students",
    "view,add,edit,delete,export",
  ),
  f(
    "approval",
    "Student approval",
    "Approve pending registrations",
    "Students",
    "view,approve",
  ),
  f("qr", "QR card", "View or print student QR", "Students", "view,export"),
  f(
    "classes",
    "Classes",
    "Class and batch management",
    "Classes",
    "view,add,edit,delete",
  ),
  f(
    "marking",
    "Attendance marking",
    "QR scan or manual",
    "Attendance",
    "view,add,edit",
  ),
  f(
    "correction",
    "Attendance correction",
    "Fix a mark within 24h",
    "Attendance",
    "view,edit",
  ),
  f(
    "fees",
    "Fee records",
    "Monthly dues and filters",
    "Fees",
    "view,edit,export",
  ),
  f(
    "slipup",
    "Bank slip upload",
    "Upload a slip for a student",
    "Fees",
    "view,add",
  ),
  f(
    "slipappr",
    "Slip approval",
    "Approve or reject slips",
    "Fees",
    "view,approve",
  ),
  f("receipts", "Receipts", "Download payment receipts", "Fees", "view,export"),
  f("grace", "Grace period", "Extend grace for a student", "Fees", "view,edit"),
  f("log", "Message log", "Sent, queued, failed", "Messages", "view,export"),
  f("alerts", "Send alerts", "Absence, fee, custom", "Messages", "view,send"),
  f(
    "templates",
    "Message templates",
    "Enable or disable templates",
    "Messages",
    "view,edit",
  ),
  f(
    "settings",
    "Settings",
    "Shop profile, send times",
    "Administration",
    "view,edit",
  ),
  f(
    "users",
    "Users",
    "Add or remove staff accounts",
    "Administration",
    "view,add,edit,delete",
  ),
  f("permissions", "Permissions", "This screen", "Administration", "view,edit"),
];

export const STAFF: StaffUser[] = [
  { id: "u1", name: "Nimal Perera", role: "teacher" },
  { id: "u2", name: "Dilani Silva", role: "assistant" },
  { id: "u3", name: "Chamara Jayasinghe", role: "assistant" },
  { id: "u4", name: "Hasini Ranasinghe", role: "accountant" },
  { id: "u5", name: "Kavindu Perera", role: "student" },
];

const parse = (m: Record<string, string>): PermissionMap =>
  Object.fromEntries(
    Object.entries(m).map(([k, v]) => [
      k,
      v.split(",") as PermissionMap[string],
    ]),
  );

const ASSISTANT = parse({
  roster: "view,add,edit,export",
  approval: "view",
  qr: "view,export",
  classes: "view",
  marking: "view,add,edit",
  correction: "view,edit",
  fees: "view,export",
  slipup: "view,add",
  slipappr: "view",
  receipts: "view,export",
  grace: "view",
  log: "view,export",
  alerts: "view,send",
  templates: "view",
  settings: "view",
});

const ACCOUNTANT = parse({
  roster: "view",
  fees: "view,edit,export",
  slipup: "view,add",
  slipappr: "view,approve",
  receipts: "view,export",
  grace: "view",
});

export function initialStore(features: Feature[]): PermissionStore {
  return {
    roles: {
      teacher: Object.fromEntries(features.map((x) => [x.key, [...x.actions]])),
      assistant: ASSISTANT,
      accountant: ACCOUNTANT,
      student: {},
    },
    users: {},
  };
}
