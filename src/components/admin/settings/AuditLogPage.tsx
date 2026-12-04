"use client";

// Settings → Audit log: every change made to the store settings.
import { useEffect, useState } from "react";
import { PageHeading } from "@/components/ui/PageHeading";
import { SettingsHistory } from "@/components/admin/settings/SettingsHistory";
import { fetchAdminSettings, type AdminSetting } from "@/services/adminSettingsApi";

export function AuditLogPage() {
  const [settings, setSettings] = useState<AdminSetting[]>([]);
  const [settingKey, setSettingKey] = useState("");

  useEffect(() => {
    fetchAdminSettings()
      .then((result) => setSettings(result.settings))
      .catch(() => setSettings([]));
  }, []);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        description="Every change made to the store settings: who changed it, from what to what, and when."
        eyebrow="Settings"
        title="Audit log"
      />
      {settings.length > 0 && (
        <label className="grid w-full gap-1 text-sm font-medium sm:w-80">
          Setting
          <select
            className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
            id="audit-setting"
            onChange={(event) => setSettingKey(event.target.value)}
            value={settingKey}
          >
            <option value="">All settings</option>
            {settings.map((setting) => (
              <option key={setting.key} value={setting.key}>
                {setting.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <SettingsHistory settingKey={settingKey || undefined} />
    </div>
  );
}
