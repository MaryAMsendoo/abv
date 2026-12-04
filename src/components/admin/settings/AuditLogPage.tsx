"use client";

// Settings → Audit log: every staff action (Super Admin only) and every
// change made to the store settings.
import { useEffect, useState } from "react";
import { PageHeading } from "@/components/ui/PageHeading";
import { SettingsHistory } from "@/components/admin/settings/SettingsHistory";
import { StaffActivityLog } from "@/components/admin/settings/StaffActivityLog";
import { useAuth } from "@/context/auth-context";
import { fetchAdminSettings, type AdminSetting } from "@/services/adminSettingsApi";

function SettingChanges() {
  const [settings, setSettings] = useState<AdminSetting[]>([]);
  const [settingKey, setSettingKey] = useState("");

  useEffect(() => {
    fetchAdminSettings()
      .then((result) => setSettings(result.settings))
      .catch(() => setSettings([]));
  }, []);

  return (
    <section className="grid gap-4">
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
    </section>
  );
}

export function AuditLogPage() {
  const { account } = useAuth();
  const canSeeStaff = account?.permissions.includes("staff.manage") ?? false;
  const canSeeSettings = account?.permissions.includes("settings.read") ?? false;
  const [tab, setTab] = useState<"staff" | "settings">(canSeeStaff ? "staff" : "settings");
  const active = canSeeStaff ? tab : "settings";

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        description={
          canSeeStaff
            ? "Everything staff do in the admin, and every change to the store settings: who, what and when."
            : "Every change made to the store settings: who changed it, from what to what, and when."
        }
        eyebrow="Settings"
        title="Audit log"
      />
      {canSeeStaff && canSeeSettings && (
        <div aria-label="Which log" className="inline-flex justify-self-start rounded-lg border border-border bg-white p-1" role="group">
          {([
            ["staff", "Staff actions"],
            ["settings", "Setting changes"],
          ] as const).map(([key, label]) => (
            <button
              aria-pressed={active === key}
              className={`min-h-9 rounded-md px-4 text-sm font-medium transition-colors ${active === key ? "bg-foreground text-white" : "text-muted hover:text-foreground"}`}
              key={key}
              onClick={() => setTab(key)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {active === "staff" ? <StaffActivityLog /> : <SettingChanges />}
    </div>
  );
}
