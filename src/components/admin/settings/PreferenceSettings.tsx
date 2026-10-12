"use client";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SettingSwitch } from "@/components/admin/settings/SettingSwitch";
import { useAdminState } from "@/context/AdminState";

export function PreferenceSettings() {
  const { settings, updateSettings } = useAdminState();

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Preferences</h2>
        <Badge tone="neutral">Applies immediately</Badge>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">
        Two flags an admin can flip while working through the prototype. Each records an intent
        only: this frontend sends nothing and schedules nothing.
      </p>

      <div className="mt-5 grid gap-4">
        <SettingSwitch
          checked={settings.orderNotifications}
          description="Marks that new orders should be flagged to whoever is on desk. No message, email or push is sent from this prototype."
          id="settings-order-notifications"
          label="Order notifications"
          onCheckedChange={(next) => updateSettings({ orderNotifications: next })}
        />
        <SettingSwitch
          checked={settings.lowStockAlerts}
          description="Marks that the inventory page should be watched for products at or below their reorder point. The stock figures themselves are unchanged."
          id="settings-low-stock-alerts"
          label="Low stock alerts"
          onCheckedChange={(next) => updateSettings({ lowStockAlerts: next })}
        />
      </div>

      <p className="mt-5 text-xs leading-5 text-muted">
        Sign-in, permissions, tax rates, shipping zones and any payment or gateway configuration are
        outside this page: they are unresolved upstream and would need agreement first.
      </p>
    </Card>
  );
}
