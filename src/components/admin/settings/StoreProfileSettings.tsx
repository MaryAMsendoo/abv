"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { PasswordConfirmField } from "@/components/admin/settings/PasswordConfirmField";
import { useSettingsSave } from "@/components/admin/settings/useSettingsSave";
import type { AdminSetting } from "@/services/adminSettingsApi";

import { useToast } from "@/components/ui/Toast";
type Props = {
  settings: AdminSetting[];
  canManage: boolean;
  onSaved: (settings: AdminSetting[]) => void;
};

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function StoreProfileSettings({ settings, canManage, onSaved }: Props) {
  const toast = useToast();
  const fields = useMemo(() => settings.filter((setting) => setting.group === "store"), [settings]);
  const saved = useMemo(
    () => Object.fromEntries(fields.map((field) => [field.key, asText(field.value)])),
    [fields],
  );

  const [draft, setDraft] = useState<Record<string, string>>(saved);
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [askPassword, setAskPassword] = useState(false);
  const [password, setPassword] = useState("");
  const { save, saving } = useSettingsSave();

  useEffect(() => setDraft(saved), [saved]);

  const changes = Object.fromEntries(
    fields
      .filter((field) => (draft[field.key] ?? "").trim() !== saved[field.key]?.trim())
      .map((field) => [field.key, draft[field.key] ?? ""]),
  );
  const dirty = Object.keys(changes).length > 0;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!dirty) return;
    setMessage(null);
    const outcome = await save(changes, {
      reason,
      ...(askPassword ? { confirmPassword: password } : {}),
    });
    if (outcome.status === "needs-password") {
      setAskPassword(true);
      return;
    }
    if (outcome.status === "failed") {
      setFieldErrors(outcome.fieldErrors);
      setMessage({ tone: "danger", text: outcome.message });
      return;
    }
    setFieldErrors({});
    setReason("");
    setPassword("");
    setAskPassword(false);
    setMessage(null);
    toast("Store profile saved.", { tone: "success" });
    onSaved(outcome.settings);
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Store profile</h2>
        {!canManage ? (
          <Badge tone="neutral">View only</Badge>
        ) : (
          dirty && <Badge tone="warning">Unsaved changes</Badge>
        )}
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">
        Shown to customers on the contact page and in the footer, and used in store emails.
      </p>

      <form className="mt-5 grid gap-5 sm:grid-cols-2" onSubmit={(event) => void submit(event)}>
        {fields.map((field) => {
          const common = {
            id: `setting-${field.key}`,
            label: field.label,
            value: draft[field.key] ?? "",
            disabled: !canManage || saving,
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
              setDraft((current) => ({ ...current, [field.key]: event.target.value })),
          };
          if (field.input === "textarea") {
            return (
              <div className="grid gap-1.5 sm:col-span-2" key={field.key}>
                <Textarea {...common} />
                {fieldErrors[field.key] && (
                  <p className="text-sm text-danger">{fieldErrors[field.key]}</p>
                )}
              </div>
            );
          }
          return (
            <Input
              {...common}
              error={fieldErrors[field.key]}
              key={field.key}
              type={field.input === "email" ? "email" : field.input === "tel" ? "tel" : "text"}
            />
          );
        })}

        {canManage && (
          <>
            <div className="sm:col-span-2">
              <Input
                disabled={saving}
                id="setting-store-reason"
                label="Note for the change history (optional)"
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
                value={reason}
              />
            </div>
            {askPassword && (
              <div className="sm:col-span-2">
                <PasswordConfirmField
                  id="setting-store-password"
                  onChange={setPassword}
                  value={password}
                />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <Button disabled={!dirty || saving} type="submit">
                {saving ? "Saving..." : "Save store profile"}
              </Button>
              <Button
                disabled={!dirty || saving}
                onClick={() => {
                  setDraft(saved);
                  setFieldErrors({});
                  setMessage(null);
                }}
                variant="outline"
              >
                Discard changes
              </Button>
              {message && (
                <p
                  className={`text-sm ${message.tone === "success" ? "text-success" : "text-danger"}`}
                  role={message.tone === "danger" ? "alert" : "status"}
                >
                  {message.text}
                </p>
              )}
            </div>
          </>
        )}
      </form>
    </Card>
  );
}
