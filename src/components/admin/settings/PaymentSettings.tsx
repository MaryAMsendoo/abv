"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PasswordConfirmField } from "@/components/admin/settings/PasswordConfirmField";
import { useSettingsSave } from "@/components/admin/settings/useSettingsSave";
import type { AdminSetting } from "@/services/adminSettingsApi";

import { useNoticeToast } from "@/components/ui/Toast";
type BankValue = { bankName: string; accountName: string; accountNumber: string };

function bankComplete(value: unknown): boolean {
  const bank = value as BankValue | null;
  return Boolean(bank && bank.bankName.trim() && bank.accountName.trim() && /^[0-9]{10}$/.test(bank.accountNumber));
}

type Props = {
  settings: AdminSetting[];
  canManage: boolean;
  onSaved: (settings: AdminSetting[]) => void;
  /** Which settings group this section edits (default: payments). */
  group?: "payments" | "orders";
};

const SECTION = {
  payments: {
    title: "Payments",
    description:
      "How long customers have to pay, and what they can pay with. Orders already placed keep the rules they were placed with.",
    saved: "Payment settings saved. They apply to orders placed from now on.",
    save: "Save payment settings",
  },
  orders: {
    title: "Orders",
    description: "Cancellations, problem reports and the minimum order. Changes apply from now on.",
    saved: "Order settings saved.",
    save: "Save order settings",
  },
} as const;

/** Payment rules: time to pay, and which Paystack methods checkout offers. */
export function PaymentSettings({ settings, canManage, onSaved, group = "payments" }: Props) {
  const section = SECTION[group];
  const fields = settings.filter((setting) => setting.group === group);
  const { save, saving } = useSettingsSave();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [reason, setReason] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useNoticeToast();

  useEffect(() => {
    setDraft(Object.fromEntries(fields.map((field) => [field.key, field.value])));
    // Reset only when the saved values change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(fields.map((field) => [field.key, field.value]))]);

  if (fields.length === 0) return null;

  const changes = Object.fromEntries(
    fields
      .filter((field) => JSON.stringify(draft[field.key]) !== JSON.stringify(field.value))
      .map((field) => [field.key, draft[field.key]]),
  );
  const dirty = Object.keys(changes).length > 0;

  async function submit(confirmPassword?: string) {
    setError("");
    setFieldErrors({});
    setNotice("");
    const outcome = await save(changes, { reason, ...(confirmPassword ? { confirmPassword } : {}) });
    if (outcome.status === "needs-password") {
      setNeedsPassword(true);
      return;
    }
    if (outcome.status === "failed") {
      // Switches have no box of their own to show a reason under, so their
      // reason (e.g. "Customers need a way to pay") replaces the general one.
      const switchReason = fields
        .filter((field) => field.input === "boolean")
        .map((field) => outcome.fieldErrors[field.key] ?? outcome.fieldErrors[`changes.${field.key}`])
        .find(Boolean);
      setError(switchReason ?? outcome.message);
      setFieldErrors(outcome.fieldErrors);
      return;
    }
    setNeedsPassword(false);
    setPassword("");
    setReason("");
    setNotice(section.saved);
    onSaved(outcome.settings);
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">{section.title}</h2>
        <Badge tone="neutral">{canManage ? "Applies to new orders" : "View only"}</Badge>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">
        {section.description}
      </p>

      <div className="mt-5 grid gap-6">
        {fields.map((field) => {
          if (field.input === "number") {
            return (
              <div className="grid max-w-sm gap-1" key={field.key}>
                <Input
                  disabled={!canManage || saving}
                  error={fieldErrors[`changes.${field.key}`] ?? fieldErrors[field.key]}
                  id={`setting-${field.key}`}
                  label={`${field.label}${field.range ? ` (${field.range.unit})` : ""}`}
                  max={field.range?.max}
                  min={field.range?.min}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      [field.key]: event.target.value === "" ? "" : Number(event.target.value),
                    }))
                  }
                  type="number"
                  value={String(draft[field.key] ?? "")}
                />
                <p className="text-xs leading-5 text-muted">
                  {field.description}
                  {field.range
                    ? ` Allowed: ${field.range.min.toLocaleString("en-NG")} to ${field.range.max.toLocaleString("en-NG")} ${field.range.unit}.`
                    : ""}
                </p>
              </div>
            );
          }
          if (field.input === "boolean") {
            const on = draft[field.key] === true;
            return (
              <label className="flex max-w-2xl cursor-pointer items-start gap-3" key={field.key}>
                <input
                  checked={on}
                  className="mt-1 size-4"
                  disabled={!canManage || saving}
                  onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.checked }))}
                  type="checkbox"
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">{field.label}</span>
                  <span className="block text-xs leading-5 text-muted">{field.description}</span>
                  {field.key === "bank_transfer_enabled" && on && !bankComplete(draft.abv_bank_details) && (
                    <span className="mt-1 block text-xs font-medium text-danger">
                      Add ABV&apos;s bank account below, or customers won&apos;t be able to choose bank transfer.
                    </span>
                  )}
                </span>
              </label>
            );
          }
          if (field.input === "bank_account") {
            const value = (draft[field.key] as BankValue | null) ?? { bankName: "", accountName: "", accountNumber: "" };
            const update = (patch: Partial<BankValue>) =>
              setDraft((current) => ({ ...current, [field.key]: { ...value, ...patch } }));
            const errorText = Object.entries(fieldErrors)
              .filter(([key]) => key.includes(field.key))
              .map(([, message]) => message)[0];
            return (
              <fieldset className="grid max-w-2xl gap-3 rounded-md border border-border p-4" key={field.key}>
                <legend className="px-1 text-sm font-medium text-foreground">{field.label}</legend>
                <p className="text-xs leading-5 text-muted">{field.description}</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input
                    disabled={!canManage || saving}
                    id="bank-name"
                    label="Bank"
                    onChange={(event) => update({ bankName: event.target.value })}
                    placeholder="e.g. Zenith Bank"
                    value={value.bankName}
                  />
                  <Input
                    disabled={!canManage || saving}
                    id="bank-account-name"
                    label="Account name"
                    onChange={(event) => update({ accountName: event.target.value })}
                    value={value.accountName}
                  />
                  <Input
                    disabled={!canManage || saving}
                    id="bank-account-number"
                    inputMode="numeric"
                    label="Account number"
                    maxLength={10}
                    onChange={(event) => update({ accountNumber: event.target.value.replace(/[^0-9]/g, "") })}
                    placeholder="10 digits"
                    value={value.accountNumber}
                  />
                </div>
                {errorText && <p className="text-sm text-danger">{errorText}</p>}
              </fieldset>
            );
          }
          if (field.input === "choices") {
            const selected = Array.isArray(draft[field.key]) ? (draft[field.key] as string[]) : [];
            return (
              <fieldset className="grid gap-2" key={field.key}>
                <legend className="text-sm font-medium text-foreground">{field.label}</legend>
                <p className="text-xs leading-5 text-muted">{field.description}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {(field.options ?? []).map((option) => {
                    const on = selected.includes(option.value);
                    return (
                      <label
                        className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm ${
                          on ? "border-brand-copper bg-brand-copper/5 text-foreground" : "border-border text-muted"
                        } ${!canManage ? "cursor-not-allowed opacity-70" : ""}`}
                        key={option.value}
                      >
                        <input
                          checked={on}
                          disabled={!canManage || saving}
                          onChange={(event) =>
                            setDraft((current) => ({
                              ...current,
                              [field.key]: event.target.checked
                                ? [...selected, option.value]
                                : selected.filter((value) => value !== option.value),
                            }))
                          }
                          type="checkbox"
                        />
                        {option.label}
                      </label>
                    );
                  })}
                </div>
                {(fieldErrors[`changes.${field.key}`] ?? fieldErrors[field.key]) && (
                  <p className="text-sm text-danger">{fieldErrors[`changes.${field.key}`] ?? fieldErrors[field.key]}</p>
                )}
              </fieldset>
            );
          }
          return null;
        })}
      </div>

      {canManage && dirty && (
        <div className="mt-6 grid gap-3 border-t border-border pt-5">
          <Input
            id={`${group}-settings-reason`}
            label="Reason for the change (optional, kept in the history)"
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            value={reason}
          />
          {needsPassword && (
            <PasswordConfirmField id={`${group}-settings-password`} onChange={setPassword} value={password} />
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={saving || (needsPassword && !password)}
              onClick={() => void submit(needsPassword ? password : undefined)}
            >
              {saving ? "Saving..." : section.save}
            </Button>
            <Button
              disabled={saving}
              onClick={() => {
                setDraft(Object.fromEntries(fields.map((field) => [field.key, field.value])));
                setNeedsPassword(false);
                setError("");
                setFieldErrors({});
              }}
              variant="outline"
            >
              Undo changes
            </Button>
          </div>
        </div>
      )}

      {notice && (
        <p className="mt-4 text-sm text-foreground" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="mt-4 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </Card>
  );
}
