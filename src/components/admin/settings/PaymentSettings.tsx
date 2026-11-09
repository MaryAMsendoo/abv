"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PasswordConfirmField } from "@/components/admin/settings/PasswordConfirmField";
import { useSettingsSave } from "@/components/admin/settings/useSettingsSave";
import type { AdminSetting } from "@/services/adminSettingsApi";

type Props = {
  settings: AdminSetting[];
  canManage: boolean;
  onSaved: (settings: AdminSetting[]) => void;
};

/** Payment rules: time to pay, and which Paystack methods checkout offers. */
export function PaymentSettings({ settings, canManage, onSaved }: Props) {
  const fields = settings.filter((setting) => setting.group === "payments");
  const { save, saving } = useSettingsSave();
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [reason, setReason] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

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
      setError(outcome.message);
      setFieldErrors(outcome.fieldErrors);
      return;
    }
    setNeedsPassword(false);
    setPassword("");
    setReason("");
    setNotice("Payment settings saved. They apply to orders placed from now on.");
    onSaved(outcome.settings);
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Payments</h2>
        <Badge tone="neutral">{canManage ? "Applies to new orders" : "View only"}</Badge>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">
        How long customers have to pay, and what they can pay with on Paystack. Orders already placed keep
        the rules they were placed with.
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
                  {field.range ? ` Allowed: ${field.range.min} to ${field.range.max} ${field.range.unit}.` : ""}
                </p>
              </div>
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
            id="payment-settings-reason"
            label="Reason for the change (optional, kept in the history)"
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            value={reason}
          />
          {needsPassword && (
            <PasswordConfirmField id="payment-settings-password" onChange={setPassword} value={password} />
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={saving || (needsPassword && !password)}
              onClick={() => void submit(needsPassword ? password : undefined)}
            >
              {saving ? "Saving..." : "Save payment settings"}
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
