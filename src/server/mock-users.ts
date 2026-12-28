import { TODAY_ISO } from "@/lib/dates";
import { STAFF_ROLES, type Account, type AccountInput } from "@/types/users";

// MOCK STORE. Real backend: hash passwords, check the caller is the teacher, end sessions on deactivation.
type Row = Account & { password: string };
type Invalid = { error: string; reason: string };
const invalid = (reason: string): Invalid => ({ error: "validation", reason });

const seed = (id: string, name: string, role: Account["role"]): Row => ({
  id,
  name,
  role,
  email: `${name.split(" ")[0].toLowerCase()}@glowtuition.lk`,
  password: "demo1234",
  active: true,
  lastLoginAt: null,
});
const g = globalThis as unknown as { __cmUsers?: Row[] };
const rows = (g.__cmUsers ??= [
  seed("u1", "Nimal Perera", "teacher"),
  seed("u2", "Dilani Silva", "assistant"),
  seed("u3", "Chamara Jayasinghe", "assistant"),
  seed("u4", "Hasini Ranasinghe", "accountant"),
]);

const dto = ({ password: _, ...a }: Row): Account => a;
const lastActiveTeacher = (r: Row) =>
  r.role === "teacher" &&
  r.active &&
  rows.filter((x) => x.role === "teacher" && x.active).length === 1;

/** Checks the fields that were sent and returns them cleaned, or the reason they are wrong. */
function clean(input: AccountInput, id?: string): AccountInput | Invalid {
  const out: AccountInput = {};
  if (input.name !== undefined) {
    out.name = String(input.name).trim();
    if (!out.name || out.name.length > 60) return invalid("name_required");
  }
  if (input.email !== undefined) {
    out.email = String(input.email).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(out.email)) return invalid("email_invalid");
    if (rows.some((r) => r.email === out.email && r.id !== id))
      return invalid("email_taken");
  }
  if (input.role !== undefined) {
    if (!STAFF_ROLES.includes(input.role)) return invalid("role_invalid");
    out.role = input.role;
  }
  if (input.password) {
    if (String(input.password).length < 6) return invalid("password_short");
    out.password = String(input.password);
  }
  if (typeof input.active === "boolean") out.active = input.active;
  return out;
}

export const users = {
  list: () => rows.map(dto),

  create(input: AccountInput | null): Account | Invalid {
    const c = clean({
      name: input?.name ?? "",
      email: input?.email ?? "",
      role: input?.role ?? "assistant",
      password: input?.password,
    });
    if ("error" in c) return c;
    if (!("password" in c)) return invalid("password_short");
    const row: Row = {
      ...(c as Required<AccountInput>),
      id: `u${Date.now()}`,
      active: true,
      lastLoginAt: null,
    };
    rows.push(row);
    return dto(row);
  },

  update(id: string, input: AccountInput | null): Account | Invalid | null {
    const r = rows.find((x) => x.id === id);
    if (!r) return null;
    const c = clean(input ?? {}, id);
    if ("error" in c) return c;
    const losesTeacher =
      c.active === false || (c.role !== undefined && c.role !== "teacher");
    if (losesTeacher && lastActiveTeacher(r)) return invalid("last_teacher");
    Object.assign(r, c);
    return dto(r);
  },

  remove(id: string): true | Invalid | null {
    const i = rows.findIndex((x) => x.id === id);
    if (i < 0) return null;
    if (lastActiveTeacher(rows[i])) return invalid("last_teacher");
    rows.splice(i, 1);
    return true;
  },

  login(email: string, password: string): Account | Invalid {
    const r = rows.find((x) => x.email === email.trim().toLowerCase());
    if (!r || r.password !== password) return invalid("bad_credentials");
    if (!r.active) return invalid("deactivated");
    r.lastLoginAt = `${TODAY_ISO}T${new Date().toISOString().slice(11, 19)}Z`;
    return dto(r);
  },
};
