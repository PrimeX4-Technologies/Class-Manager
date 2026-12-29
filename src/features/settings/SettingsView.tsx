"use client";

import { toast } from "@/lib/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input } from "@/components/ui/Field";
import { useAuth } from "@/features/auth/AuthProvider";
import { ReceiptPaper } from "@/features/fees/ReceiptPaper";
import { useShopProfile } from "@/features/settings/useShopProfile";
import { updateShopProfile } from "@/lib/api/settings";
import { cn } from "@/lib/cn";
import { RECEIPT_WIDTHS, type ShopProfile } from "@/types";
import { SAMPLE_RECEIPT } from "./sampleReceipt";

/** Form values. The logo is a plain string here ("" means no logo). */
type Draft = Omit<ShopProfile, "logoUrl"> & { logoUrl: string };
type Errors = Partial<Record<keyof Draft | "form", string>>;

const toDraft = (s: ShopProfile): Draft => ({ ...s, logoUrl: s.logoUrl ?? "" });
const toProfile = (d: Draft): ShopProfile => ({
  ...d,
  logoUrl: d.logoUrl.trim() || null,
});
const LOGO_OK = /^(https:\/\/|\/)/;

const WIDTH_OPTIONS = RECEIPT_WIDTHS.map((w) => ({
  value: String(w),
  label: w === 80 ? "80 mm (standard roll)" : `${w} mm (narrow roll)`,
}));

const SERVER_ERRORS: Record<string, string> = {
  name_invalid: "Enter a business name (up to 60 characters).",
  address_invalid: "The address must be 120 characters or fewer.",
  phone_invalid: "The phone number must be 30 characters or fewer.",
  footer_invalid: "The footer must be 120 characters or fewer.",
  width_invalid: "Choose a supported paper width.",
  logo_invalid: "The logo address must start with https:// or /.",
};

function validate(d: Draft): Errors {
  const er: Errors = {};
  if (!d.name.trim() || d.name.trim().length > 60)
    er.name = SERVER_ERRORS.name_invalid;
  if (d.address.trim().length > 120) er.address = SERVER_ERRORS.address_invalid;
  if (d.phone.trim().length > 30) er.phone = SERVER_ERRORS.phone_invalid;
  if (d.receiptFooter.trim().length > 120)
    er.receiptFooter = SERVER_ERRORS.footer_invalid;
  const logo = d.logoUrl.trim();
  if (logo && (logo.length > 300 || !LOGO_OK.test(logo)))
    er.logoUrl = SERVER_ERRORS.logo_invalid;
  return er;
}

function Form({
  initial,
  canEdit,
}: {
  initial: ShopProfile;
  canEdit: boolean;
}) {
  const qc = useQueryClient();
  const [saved, setSaved] = useState<Draft>(() => toDraft(initial));
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [errors, setErrors] = useState<Errors>({});
  const [justSaved, setJustSaved] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
    setJustSaved(false);
  };

  const save = useMutation({
    meta: { success: "Settings saved." },
    mutationFn: () => updateShopProfile(toProfile(draft)),
    onSuccess: (data) => {
      qc.setQueryData(["shop-profile"], data); // receipts pick up the new details straight away
      setSaved(toDraft(data));
      setDraft(toDraft(data));
      setJustSaved(true);
    },
    onError: (e) =>
      setErrors({
        form:
          SERVER_ERRORS[e.message] ??
          `Could not save (${e.message}). Please try again.`,
      }),
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const er = validate(draft);
    setErrors(er);
    if (Object.keys(er).length === 0) save.mutate();
  }

  // The preview never loads an invalid logo address.
  const preview = toProfile({
    ...draft,
    logoUrl: LOGO_OK.test(draft.logoUrl.trim()) ? draft.logoUrl : "",
  });
  const ro = !canEdit;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {ro && (
          <p className="rounded-lg bg-hover px-3.5 py-2.5 text-[13px] text-muted">
            Only the teacher can change settings. You can view them here.
          </p>
        )}

        <Card>
          <CardHeader
            title="Shop profile"
            hint="Printed at the top of every receipt."
          />
          <div className="space-y-4 p-4">
            <Field label="Business name" htmlFor="set-name" error={errors.name}>
              <Input
                id="set-name"
                value={draft.name}
                disabled={ro}
                aria-invalid={!!errors.name}
                onChange={(e) => set("name", e.target.value)}
                autoComplete="off"
              />
            </Field>
            <Field label="Address" htmlFor="set-address" error={errors.address}>
              <Input
                id="set-address"
                value={draft.address}
                disabled={ro}
                aria-invalid={!!errors.address}
                onChange={(e) => set("address", e.target.value)}
                autoComplete="off"
              />
            </Field>
            <Field label="Phone" htmlFor="set-phone" error={errors.phone}>
              <Input
                id="set-phone"
                type="tel"
                value={draft.phone}
                disabled={ro}
                aria-invalid={!!errors.phone}
                onChange={(e) => set("phone", e.target.value)}
                autoComplete="off"
              />
            </Field>
            <Field
              label="Logo address (optional)"
              htmlFor="set-logo"
              error={errors.logoUrl}
              hint="A link starting with https:// to a PNG or JPG, at least 300 px wide. Leave empty for no logo."
            >
              <Input
                id="set-logo"
                inputMode="url"
                value={draft.logoUrl}
                disabled={ro}
                aria-invalid={!!errors.logoUrl}
                onChange={(e) => set("logoUrl", e.target.value)}
                placeholder="https://"
                autoComplete="off"
              />
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="Receipt" hint="How the printed receipt looks." />
          <div className="space-y-4 p-4">
            <Field
              label="Paper width"
              htmlFor="set-width"
              hint="Match the paper roll in your receipt printer."
            >
              <Dropdown
                id="set-width"
                className="w-full"
                disabled={ro}
                value={String(draft.receiptWidthMm)}
                onChange={(v) => set("receiptWidthMm", Number(v))}
                options={WIDTH_OPTIONS}
              />
            </Field>
            <Field
              label="Footer message"
              htmlFor="set-footer"
              error={errors.receiptFooter}
            >
              <Input
                id="set-footer"
                value={draft.receiptFooter}
                disabled={ro}
                aria-invalid={!!errors.receiptFooter}
                onChange={(e) => set("receiptFooter", e.target.value)}
                placeholder="e.g. Thank you!"
                autoComplete="off"
              />
            </Field>
          </div>
        </Card>

        {errors.form && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger"
          >
            {errors.form}
          </p>
        )}

        {canEdit && (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <p
              role="status"
              className={cn(
                "mr-auto text-[13px]",
                justSaved && !dirty ? "font-semibold text-ok" : "text-warn",
              )}
            >
              {justSaved && !dirty
                ? "Settings saved."
                : dirty
                  ? "You have unsaved changes."
                  : ""}
            </p>
            <Button
              disabled={!dirty || save.isPending}
              onClick={() => {
                setDraft(saved);
                setErrors({});
                toast("Changes discarded.", "warn");
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!dirty || save.isPending}
            >
              {save.isPending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        )}
      </form>

      <aside aria-label="Receipt preview">
        <Card className="lg:sticky lg:top-20">
          <CardHeader
            title="Receipt preview"
            hint="Updates as you type. Sample student and amount."
          />
          <div className="p-4">
            <div className="overflow-x-auto rounded-lg bg-hover p-3">
              <ReceiptPaper rec={SAMPLE_RECEIPT} shop={preview} />
            </div>
          </div>
        </Card>
      </aside>
    </div>
  );
}

export function SettingsView() {
  const { session } = useAuth();
  const canEdit = session?.role === "teacher"; // assistants can view settings only (SRS §3)
  const shop = useShopProfile();

  if (shop.isPending)
    return (
      <div
        aria-busy="true"
        className="h-64 animate-pulse rounded-xl border border-line bg-surface"
      />
    );
  if (shop.isError) {
    return (
      <Card className="p-8 text-center" role="alert">
        <p className="font-semibold">Could not load settings.</p>
        <p className="mt-1 text-[13px] text-muted">
          Check your connection and try again.
        </p>
        <Button className="mt-3" onClick={() => shop.refetch()}>
          Retry
        </Button>
      </Card>
    );
  }
  return <Form initial={shop.data} canEdit={canEdit} />;
}
