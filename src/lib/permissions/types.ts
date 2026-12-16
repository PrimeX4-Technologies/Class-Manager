export const ACTIONS = [
  "view",
  "add",
  "edit",
  "delete",
  "approve",
  "send",
  "export",
] as const;
export type Action = (typeof ACTIONS)[number];

export const ACTION_LABEL: Record<Action, string> = {
  view: "View",
  add: "Add",
  edit: "Edit",
  delete: "Delete",
  approve: "Approve",
  send: "Send",
  export: "Export",
};

export const GROUPS = [
  "Students",
  "Classes",
  "Attendance",
  "Fees",
  "Messages",
  "Administration",
] as const;
export type FeatureGroup = (typeof GROUPS)[number];

export const ROLES = ["teacher", "assistant", "accountant", "student"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = {
  teacher: "Teacher",
  assistant: "Assistant",
  accountant: "Accountant",
  student: "Student",
};

export interface Feature {
  key: string;
  name: string;
  description: string;
  group: FeatureGroup;
  /** Which actions make sense for this feature. Others render as "not applicable". */
  actions: Action[];
}

/** feature key -> granted actions */
export type PermissionMap = Record<string, Action[]>;

export interface PermissionStore {
  roles: Record<Role, PermissionMap>;
  /** Per-user overrides. A user without an entry inherits their role. */
  users: Record<string, PermissionMap>;
}

export interface StaffUser {
  id: string;
  name: string;
  role: Role;
}

export type Scope = { role: Role; userId: "all" | string };
