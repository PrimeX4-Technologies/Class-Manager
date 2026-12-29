"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input, inputClass } from "@/components/ui/Field";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/Modal";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAuth } from "@/features/auth/AuthProvider";
import { createUser, listUsers, removeUser, updateUser } from "@/lib/api/users";
import { formatDate } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/permissions/types";
import { STAFF_ROLES, type Account, type AccountRole } from "@/types/users";

const ERRORS: Record<string, string> = {
  name_required: "Enter a name (up to 60 characters).",
  email_invalid: "Enter a valid email address.",
  email_taken: "An account with this email already exists.",
  password_short: "The password must be at least 6 characters.",
  last_teacher: "You need at least one active teacher account.",
};
const message = (e: Error) =>
  ERRORS[e.message] ?? "Could not save. Please try again.";

function useRefreshUsers() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["users"] });
}

function UserForm({ user, onClose }: { user?: Account; onClose: () => void }) {
  const refresh = useRefreshUsers();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<AccountRole>(user?.role ?? "assistant");
  const [password, setPassword] = useState("");
  const save = useMutation({
    meta: { success: user ? "User updated." : "User added." },
    mutationFn: () => {
      const input = { name, email, role, password };
      return user ? updateUser(user.id, input) : createUser(input);
    },
    onSuccess: () => {
      refresh();
      onClose();
    },
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <ModalHeader
        title={user ? "Edit user" : "Add user"}
        description="This person signs in with the email and password."
        onClose={onClose}
      />
      <ModalBody>
        <Field label="Full name" htmlFor="u-name">
          <Input
            id="u-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
          />
        </Field>
        <Field label="Email" htmlFor="u-email">
          <Input
            id="u-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="off"
          />
        </Field>
        <Field label="Role" htmlFor="u-role">
          <Dropdown
            id="u-role"
            fullWidth
            value={role}
            onChange={(v) => setRole(v as AccountRole)}
            options={STAFF_ROLES.map((r) => ({
              value: r,
              label: ROLE_LABEL[r],
            }))}
          />
        </Field>
        <Field
          label={user ? "New password" : "Password"}
          htmlFor="u-pass"
          hint={
            user
              ? "Leave empty to keep the current one."
              : "At least 6 characters."
          }
        >
          <Input
            id="u-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </Field>
        {save.isError && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
          >
            {message(save.error)}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </ModalFooter>
    </form>
  );
}

function RemoveForm({ user, onClose }: { user: Account; onClose: () => void }) {
  const refresh = useRefreshUsers();
  const remove = useMutation({
    meta: { success: "User removed." },
    mutationFn: () => removeUser(user.id),
    onSuccess: () => {
      refresh();
      onClose();
    },
  });
  return (
    <>
      <ModalHeader title="Remove user" onClose={onClose} />
      <ModalBody>
        <p className="text-[13px]">
          Remove {user.name} ({user.email})? To block sign-in for a while, use
          Deactivate instead.
        </p>
        {remove.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {message(remove.error)}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="danger"
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
        >
          Remove
        </Button>
      </ModalFooter>
    </>
  );
}

export function UsersView() {
  const { session } = useAuth();
  const isTeacher = session?.role === "teacher";
  const refresh = useRefreshUsers();
  const [q, setQ] = useState("");
  const [form, setForm] = useState<{ user?: Account } | null>(null);
  const [removing, setRemoving] = useState<Account | null>(null);
  const query = useQuery({
    queryKey: ["users"],
    queryFn: listUsers,
    enabled: isTeacher,
  });
  const toggle = useMutation({
    meta: {
      success: (_data, v) =>
        (v as Account).active ? "User deactivated." : "User activated.",
    },
    mutationFn: (u: Account) => updateUser(u.id, { active: !u.active }),
    onSuccess: refresh,
  });

  if (!isTeacher)
    return (
      <Card className="p-8 text-center text-[13px] text-muted">
        Only the teacher can manage users.
      </Card>
    );

  const all = query.data?.items ?? [];
  const term = q.trim().toLowerCase();
  const items = all.filter((u) =>
    `${u.name} ${u.email}`.toLowerCase().includes(term),
  );
  const active = all.filter((u) => u.active).length;
  const stats = [
    ["Total users", all.length],
    ["Active", active],
    ["Deactivated", all.length - active],
    ["Have signed in", all.filter((u) => u.lastLoginAt).length],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">Staff login accounts.</p>
        <Button variant="primary" onClick={() => setForm({})}>
          <UserPlus size={15} aria-hidden /> Add user
        </Button>
      </div>

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {stats.map(([label, value]) => (
          <Card key={label} className="p-3.5">
            <div className="text-xs font-semibold text-muted">{label}</div>
            <div className="mt-1 text-2xl font-bold">
              {query.data ? value : "–"}
            </div>
          </Card>
        ))}
      </section>

      {toggle.isError && (
        <p
          role="alert"
          className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger"
        >
          {message(toggle.error)}
        </p>
      )}

      <Card className="overflow-hidden">
        <div className="border-b border-line p-3">
          <input
            type="search"
            aria-label="Search users"
            placeholder="Search name or email"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={`${inputClass} sm:max-w-72`}
          />
        </div>
        {query.isPending ? (
          <div
            aria-busy="true"
            className="m-4 h-32 animate-pulse rounded-lg bg-hover"
          />
        ) : query.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-semibold">Could not load users.</p>
            <Button className="mt-3" onClick={() => query.refetch()}>
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-[13px] text-muted">
            No users found.
          </p>
        ) : (
          <ul>
            {items.map((u) => (
              <li
                key={u.id}
                className="flex flex-col gap-2 border-b border-line px-4 py-3 last:border-b-0 lg:flex-row lg:items-center lg:gap-4"
              >
                <div className="min-w-0 lg:flex-1">
                  <div className="flex items-start justify-between gap-3 lg:justify-start">
                    <div className="min-w-0 break-words text-[13px] font-semibold">
                      {u.name}
                    </div>
                    <StatusPill tone={u.active ? "ok" : "neutral"}>
                      {u.active ? "Active" : "Deactivated"}
                    </StatusPill>
                  </div>
                  <div className="break-all text-xs text-muted">{u.email}</div>
                  <div className="text-xs text-muted">
                    {ROLE_LABEL[u.role]} ·{" "}
                    {u.lastLoginAt
                      ? `Last sign-in ${formatDate(u.lastLoginAt.slice(0, 10))}`
                      : "Never signed in"}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 *:flex-auto lg:*:flex-none">
                  <Button
                    size="sm"
                    aria-label={`Edit ${u.name}`}
                    onClick={() => setForm({ user: u })}
                  >
                    <Pencil size={14} aria-hidden /> Edit
                  </Button>
                  <Button
                    size="sm"
                    aria-label={`${u.active ? "Deactivate" : "Activate"} ${u.name}`}
                    disabled={toggle.isPending}
                    onClick={() => toggle.mutate(u)}
                  >
                    {u.active ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    aria-label={`Remove ${u.name}`}
                    onClick={() => setRemoving(u)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} label="User">
        {form && <UserForm user={form.user} onClose={() => setForm(null)} />}
      </Modal>
      <Modal
        open={!!removing}
        onClose={() => setRemoving(null)}
        label="Remove user"
      >
        {removing && (
          <RemoveForm user={removing} onClose={() => setRemoving(null)} />
        )}
      </Modal>
    </div>
  );
}
