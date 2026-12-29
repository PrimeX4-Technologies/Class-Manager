"use client";

import { confirm } from "@/lib/confirm";
import { toast } from "@/lib/toast";
import { Check, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { listUsers } from "@/lib/api/users";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, inputClass } from "@/components/ui/Field";
import { cn } from "@/lib/cn";
import { INITIAL_FEATURES, STAFF, initialStore } from "@/lib/permissions/data";
import {
  addFeature,
  effectiveMap,
  hasOverride,
  resetUser,
  setAll,
  toggle,
} from "@/lib/permissions/logic";
import {
  ACTIONS,
  ACTION_LABEL,
  ROLES,
  ROLE_LABEL,
  type Feature,
  type PermissionStore,
  type Role,
  type Scope,
} from "@/lib/permissions/types";
import { NewFeatureForm } from "./NewFeatureForm";

const PAGE_SIZES = [6, 10, 20];
const ROW =
  "grid grid-cols-4 md:grid-cols-[minmax(200px,2.2fr)_repeat(7,minmax(0,1fr))]";

interface Draft {
  features: Feature[];
  store: PermissionStore;
}

export function PermissionsPage() {
  const [draft, setDraft] = useState<Draft>(() => ({
    features: INITIAL_FEATURES,
    store: initialStore(INITIAL_FEATURES),
  }));
  const [saved, setSaved] = useState(() => JSON.stringify(draft));
  const [justSaved, setJustSaved] = useState(false);
  const [role, setRole] = useState<Role>("assistant");
  const [userId, setUserId] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(PAGE_SIZES[1]);
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);

  const { features, store } = draft;
  const dirty = useMemo(() => JSON.stringify(draft) !== saved, [draft, saved]);
  // Staff come from the Users screen. Students are not managed there.
  const accounts = useQuery({ queryKey: ["users"], queryFn: listUsers });
  const users = (
    role === "student" ? STAFF : (accounts.data?.items ?? [])
  ).filter((u) => u.role === role);
  const scope: Scope = { role, userId };
  const map = effectiveMap(store, scope);
  const custom = hasOverride(store, scope);
  const term = q.trim().toLowerCase();
  const found = features.filter((f) =>
    `${f.name} ${f.description} ${f.group}`.toLowerCase().includes(term),
  );
  const pages = Math.max(1, Math.ceil(found.length / size));
  const current = Math.min(page, pages);
  const rows = found.slice((current - 1) * size, current * size);
  const selectedUser = users.find((u) => u.id === userId);

  const edit = (fn: (s: PermissionStore) => PermissionStore) => {
    setDraft((d) => ({ ...d, store: fn(d.store) }));
    setJustSaved(false);
  };

  function changeRole(next: Role) {
    setRole(next);
    setUserId("all");
    setPage(1);
  }

  function save() {
    setSaved(JSON.stringify(draft));
    setJustSaved(true);
    toast("Permissions saved.");
  }
  function cancel() {
    setDraft(JSON.parse(saved));
    toast("Changes discarded.", "warn");
    setJustSaved(false);
  }

  const heading = selectedUser
    ? `${selectedUser.name} · ${custom ? "custom access" : "uses role access"}`
    : `${ROLE_LABEL[role]} role · applies to ${users.length} user${users.length === 1 ? "" : "s"}`;

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-start gap-3 p-4">
        <Field label="Role" htmlFor="role">
          <Dropdown
            id="role"
            value={role}
            onChange={(v) => changeRole(v as Role)}
            options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
          />
        </Field>
        <Field label="User" htmlFor="user">
          <Dropdown
            id="user"
            value={userId}
            onChange={setUserId}
            options={[
              {
                value: "all",
                label: `All ${ROLE_LABEL[role].toLowerCase()} users (role default)`,
              },
              ...users.map((u) => ({
                value: u.id,
                label: u.name + (u.id in store.users ? " (custom)" : ""),
              })),
            ]}
          />
        </Field>
      </Card>

      <p
        role="status"
        className={cn(
          "rounded-lg px-3.5 py-2.5 text-[13px]",
          justSaved && !dirty ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn",
        )}
      >
        {justSaved && !dirty
          ? "All changes saved."
          : `${userId === "all" ? `Changes apply to every ${ROLE_LABEL[role].toLowerCase()} without a custom setting.` : "Changes apply only to this user and override the role."} The server enforces every permission; hiding a button is not security.`}
      </p>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <h2 className="mr-auto text-sm font-semibold">{heading}</h2>
          {custom && (
            <Button
              size="sm"
              onClick={async () => {
                const ok = await confirm({
                  title: "Reset to role access?",
                  text: "This user's custom permissions will be removed.",
                  action: "Reset",
                });
                if (!ok) return;
                edit((s) => resetUser(s, userId));
                toast("Reset to role access. Save to keep it.", "warn");
              }}
            >
              Reset to role
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => {
              edit((s) => setAll(s, scope, features, true));
              toast("All selected. Save to keep it.", "warn");
            }}
          >
            Select all
          </Button>
          <Button
            size="sm"
            onClick={async () => {
              const ok = await confirm({
                title: "Clear all permissions?",
                text: "Every permission shown for this role or user will be removed.",
                action: "Clear all",
              });
              if (!ok) return;
              edit((s) => setAll(s, scope, features, false));
              toast("All cleared. Save to keep it.", "warn");
            }}
          >
            Clear all
          </Button>
          <Button size="sm" variant="primary" onClick={() => setAdding(true)}>
            <Plus size={14} aria-hidden /> New feature
          </Button>
        </div>

        {adding && (
          <NewFeatureForm
            onCancel={() => setAdding(false)}
            onAdd={(feature) => {
              setDraft((d) => ({
                features: [...d.features, feature],
                store: addFeature(d.store, feature),
              }));
              setAdding(false);
              setQ("");
              setJustSaved(false);
              toast("Feature added. Save to keep it.", "warn");
              setPage(Math.ceil((features.length + 1) / size));
            }}
          />
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line p-3">
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search features</span>
            <Search
              size={15}
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search feature"
              className={`${inputClass} pl-9`}
            />
          </label>
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <label htmlFor="size">Show</label>
            <Dropdown
              id="size"
              className="w-[4.5rem]"
              value={String(size)}
              onChange={(v) => {
                setSize(+v);
                setPage(1);
              }}
              options={PAGE_SIZES.map((n) => ({
                value: String(n),
                label: String(n),
              }))}
            />
            <span>entries</span>
          </div>
        </div>

        {found.length === 0 && (
          <p className="p-8 text-center text-[13px] text-muted">
            No features match your search.
          </p>
        )}

        <div role="table" aria-label="Permission matrix">
          <div
            role="row"
            className={cn(
              ROW,
              "hidden border-b border-line bg-hover text-xs font-semibold text-muted md:grid",
            )}
          >
            <div role="columnheader" className="px-4 py-2">
              Feature
            </div>
            {ACTIONS.map((a) => (
              <div role="columnheader" key={a} className="py-2 text-center">
                {ACTION_LABEL[a]}
              </div>
            ))}
          </div>

          {rows.map((feature) => (
            <div
              role="row"
              key={feature.key}
              className={cn(
                ROW,
                "items-center border-b border-line last:border-b-0",
              )}
            >
              <div
                role="rowheader"
                className="col-span-4 px-4 pb-1 pt-3 md:col-span-1 md:py-2.5"
              >
                <div className="text-[13px] font-semibold">{feature.name}</div>
                <div className="text-xs text-muted">{feature.description}</div>
                <div className="text-xs text-muted">{feature.group}</div>
              </div>
              {ACTIONS.map((a) => {
                if (!feature.actions.includes(a)) {
                  return (
                    <div
                      role="cell"
                      key={a}
                      className="hidden justify-center text-line md:flex"
                      aria-label={`${ACTION_LABEL[a]} not applicable`}
                    >
                      –
                    </div>
                  );
                }
                const on = (map[feature.key] ?? []).includes(a);
                return (
                  <div
                    role="cell"
                    key={a}
                    className="flex flex-col items-center gap-1 px-1 py-2.5"
                  >
                    <span className="text-xs text-muted md:hidden">
                      {ACTION_LABEL[a]}
                    </span>
                    <button
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`${feature.name}: ${ACTION_LABEL[a]}`}
                      onClick={() =>
                        edit((s) => toggle(s, scope, feature.key, a))
                      }
                      className={cn(
                        "flex size-7 items-center justify-center rounded-md border-[1.5px] transition-colors md:size-6",
                        on
                          ? "border-brand bg-brand text-white"
                          : "border-muted bg-surface hover:bg-hover",
                      )}
                    >
                      {on && <Check size={15} strokeWidth={3} aria-hidden />}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 text-[13px] text-muted">
          <span>
            Showing {found.length ? (current - 1) * size + 1 : 0}–
            {Math.min(current * size, found.length)} of {found.length} features
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <PageBtn
              label="Previous page"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft size={16} aria-hidden />
            </PageBtn>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <PageBtn
                key={n}
                label={`Page ${n}`}
                active={n === current}
                onClick={() => setPage(n)}
              >
                {n}
              </PageBtn>
            ))}
            <PageBtn
              label="Next page"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              <ChevronRight size={16} aria-hidden />
            </PageBtn>
          </div>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Button disabled={!dirty} onClick={cancel}>
          Cancel
        </Button>
        <Button variant="primary" disabled={!dirty} onClick={save}>
          Save changes
        </Button>
      </div>
    </div>
  );
}

function PageBtn({
  children,
  label,
  active,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      aria-current={active ? "page" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-lg border border-line font-semibold disabled:opacity-40",
        active
          ? "border-brand bg-brand text-white"
          : "bg-surface text-ink hover:bg-hover",
      )}
    >
      {children}
    </button>
  );
}
