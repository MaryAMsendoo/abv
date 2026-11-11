"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PasswordConfirmField } from "@/components/admin/settings/PasswordConfirmField";
import { SettingSwitch } from "@/components/admin/settings/SettingSwitch";
import { useSettingsSave } from "@/components/admin/settings/useSettingsSave";
import { Button } from "@/components/ui/Button";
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
  const [pending, setPending] = useState<{ key: string; value: boolean } | null>(null);
  const [password, setPassword] = useState("");

  async function apply(key: string, value: boolean, confirmPassword?: string) {
    setError("");
    const outcome = await save({ [key]: value }, confirmPassword ? { confirmPassword } : {});
    if (outcome.status === "needs-password") {
      setPending({ key, value });
      return;
    }
    if (outcome.status === "failed") {
      setError(outcome.message);
      return;
    }
    setPending(null);
    setPassword("");
    onSaved(outcome.settings);
    toast("Saved.", { tone: "success" });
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
        {switches.map((setting) => (
          <SettingSwitch
            checked={setting.value === true}
            description={setting.description}
            disabled={!canManage || saving}
            id={`setting-${setting.key}`}
            key={setting.key}
            label={setting.label}
            onCheckedChange={(next) => void apply(setting.key, next)}
          />
        ))}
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
