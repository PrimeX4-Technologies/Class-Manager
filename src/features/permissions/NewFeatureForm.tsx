"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input } from "@/components/ui/Field";
import {
  ACTIONS,
  ACTION_LABEL,
  GROUPS,
  type Action,
  type Feature,
  type FeatureGroup,
} from "@/lib/permissions/types";

export function NewFeatureForm({
  onAdd,
  onCancel,
}: {
  onAdd: (f: Feature) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [group, setGroup] = useState<FeatureGroup>("Students");
  const [actions, setActions] = useState<Action[]>(["view"]);
  const [error, setError] = useState("");

  function submit() {
    if (!name.trim()) return setError("Enter a feature name.");
    if (actions.length === 0) return setError("Pick at least one action.");
    onAdd({
      key: `custom-${Date.now()}`,
      name: name.trim(),
      description: "Added from this screen",
      group,
      actions: ACTIONS.filter((a) => actions.includes(a)),
    });
  }

  return (
    <div className="space-y-3 border-b border-line bg-hover p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Feature name" htmlFor="nf-name">
          <Input
            id="nf-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Exam results"
          />
        </Field>
        <Field label="Group" htmlFor="nf-group">
          <Dropdown
            id="nf-group"
            fullWidth
            value={group}
            onChange={(v) => setGroup(v as FeatureGroup)}
            options={GROUPS.map((g) => ({ value: g, label: g }))}
          />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold">
          Actions this feature supports
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {ACTIONS.map((a) => (
            <label key={a} className="flex items-center gap-1.5 text-[13px]">
              <input
                type="checkbox"
                className="size-4 accent-brand"
                checked={actions.includes(a)}
                onChange={() =>
                  setActions((cur) =>
                    cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a],
                  )
                }
              />
              {ACTION_LABEL[a]}
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
        >
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button variant="primary" onClick={submit}>
          Add feature
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}