export const STAFF_ROLES = ["teacher", "assistant", "accountant"] as const;
export type AccountRole = (typeof STAFF_ROLES)[number];

/** A staff login account. The password is never sent to the browser. */
export interface Account {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  active: boolean;
  lastLoginAt: string | null;
}

export interface AccountInput {
  name?: string;
  email?: string;
  role?: AccountRole;
  active?: boolean;
  /** Required for a new account. When editing, leave empty to keep the old one. */
  password?: string;
}
