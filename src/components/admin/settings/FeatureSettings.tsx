"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PasswordConfirmField } from "@/components/admin/settings/PasswordConfirmField";
import { SettingSwitch } from "@/components/admin/settings/SettingSwitch";
import { useSettingsSave } from "@/components/admin/settings/useSettingsSave";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { AdminSetting } from "@/services/adminSettingsApi";

import { useToast } from "@/components/ui/Toast";
type Props = {
  settings: AdminSetting[];
  canManage: boolean;
  onSaved: (settings: AdminSetting[]) => void;
};

export function FeatureSettings({ settings, canManage, onSaved }: Props) {
  const toast = useToast();
  const switches = settings.filter((setting) => setting.group === "features");
  const { save, saving } = useSettingsSave();
  const [error, setError] = useState("");
  const [pending, setPending] = useState<{ key: string; value: boolean | string | number } | null>(null);
  const [password, setPassword] = useState("");
  // Text settings (e.g. the welcome code), as typed.
  const [texts, setTexts] = useState<Record<string, string>>({});
  // The server's reason a text setting was refused, shown under its box.
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function apply(key: string, value: boolean | string | number, confirmPassword?: string) {
    setError("");
    const outcome = await save({ [key]: value }, confirmPassword ? { confirmPassword } : {});
    if (outcome.status === "needs-password") {
      setPending({ key, value });
      return;
    }
    if (outcome.status === "failed") {
      const specific = outcome.fieldErrors[key] ?? outcome.fieldErrors[`changes.${key}`];
      if (specific && typeof value !== "boolean") {
        setFieldErrors((current) => ({ ...current, [key]: specific }));
      } else {
        setError(specific ?? outcome.message);
      }
      return;
    }
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setPending(null);
    setPassword("");
    setTexts((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    onSaved(outcome.settings);
    toast(
      typeof value === "string"
        ? value.trim()
          ? `Saved: ${value.trim().toUpperCase()}.`
          : "Cleared."
        : "Saved.",
      { tone: "success" },
    );
  }

  if (switches.length === 0) return null;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Features</h2>
        <Badge tone="neutral">{canManage ? "Applies immediately" : "View only"}</Badge>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">
        Turn store features on or off for every customer.
      </p>

      <div className="mt-5 grid gap-4">
        {switches.map((setting) =>
          setting.input === "boolean" ? (
            <SettingSwitch
              checked={setting.value === true}
              description={setting.description}
              disabled={!canManage || saving}
              id={`setting-${setting.key}`}
              key={setting.key}
              label={setting.label}
              onCheckedChange={(next) => void apply(setting.key, next)}
            />
          ) : setting.input === "number" ? (
            // A whole number (e.g. offer emails per day).
            <form
              className="grid gap-3 rounded-lg border border-border bg-surface-subtle p-4"
              key={setting.key}
              onSubmit={(event) => {
                event.preventDefault();
                const typed = (texts[setting.key] ?? String(setting.value ?? "")).replace(/,/g, "").trim();
                if (!/^\d+$/.test(typed)) {
                  setFieldErrors((current) => ({ ...current, [setting.key]: "Enter a whole number." }));
                  return;
                }
                void apply(setting.key, Number(typed));
              }}
            >
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-40">
                  <Input
                    disabled={!canManage || saving}
                    error={fieldErrors[setting.key]}
                    id={`setting-${setting.key}`}
                    inputMode="numeric"
                    label={setting.label}
                    maxLength={6}
                    onChange={(event) => {
                      setTexts((current) => ({ ...current, [setting.key]: event.target.value }));
                      setFieldErrors((current) => {
                        const next = { ...current };
                        delete next[setting.key];
                        return next;
                      });
                    }}
                    value={texts[setting.key] ?? String(setting.value ?? "")}
                  />
                </div>
                <Button
                  disabled={!canManage || saving || (texts[setting.key] ?? String(setting.value ?? "")) === String(setting.value ?? "")}
                  type="submit"
                >
                  Save
                </Button>
              </div>
              <p className="text-sm leading-6 text-muted">{setting.description}</p>
            </form>
          ) : (
            <form
              className="grid gap-3 rounded-lg border border-border bg-surface-subtle p-4"
              key={setting.key}
              onSubmit={(event) => {
                event.preventDefault();
                void apply(setting.key, texts[setting.key] ?? String(setting.value ?? ""));
              }}
            >
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-48 flex-1 sm:max-w-xs">
                  <Input
                    className="font-mono uppercase"
                    disabled={!canManage || saving}
                    id={`setting-${setting.key}`}
                    label={setting.label}
                    maxLength={30}
                    error={fieldErrors[setting.key]}
                    onChange={(event) => {
                      setTexts((current) => ({ ...current, [setting.key]: event.target.value }));
                      setFieldErrors((current) => {
                        const next = { ...current };
                        delete next[setting.key];
                        return next;
                      });
                    }}
                    placeholder="e.g. WELCOME10"
                    value={texts[setting.key] ?? String(setting.value ?? "")}
                  />
                </div>
                <Button
                  disabled={!canManage || saving || (texts[setting.key] ?? String(setting.value ?? "")) === String(setting.value ?? "")}
                  type="submit"
                >
                  Save
                </Button>
                {String(setting.value ?? "") !== "" && (
                  <Button
                    disabled={!canManage || saving}
                    onClick={() => void apply(setting.key, "")}
                    type="button"
                    variant="outline"
                  >
                    Turn off
                  </Button>
                )}
              </div>
              <p className="text-sm leading-6 text-muted">
                {setting.description}
                {String(setting.value ?? "") ? (
                  <span className="mt-1 block font-medium text-success">On: first-time visitors see {String(setting.value)}.</span>
                ) : (
                  <span className="mt-1 block text-muted">Off: no welcome offer is shown.</span>
                )}
              </p>
            </form>
          ),
        )}
      </div>

      {pending && (
        <form
          className="mt-4 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void apply(pending.key, pending.value, password);
          }}
        >
          <PasswordConfirmField id="setting-feature-password" onChange={setPassword} value={password} />
          <div className="flex gap-3">
            <Button disabled={saving || !password} type="submit">Confirm change</Button>
            <Button onClick={() => setPending(null)} variant="outline">Cancel</Button>
          </div>
        </form>
      )}

      {error && (
        <p className="mt-4 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </Card>
  );
}
