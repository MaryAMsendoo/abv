"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";
import { DeliverySettings } from "@/components/admin/settings/DeliverySettings";
import { EmailSettings } from "@/components/admin/settings/EmailSettings";
import { FeatureSettings } from "@/components/admin/settings/FeatureSettings";
import { PaymentSettings } from "@/components/admin/settings/PaymentSettings";
import { StoreProfileSettings } from "@/components/admin/settings/StoreProfileSettings";
import { useAuth } from "@/context/auth-context";
import { fetchAdminSettings, type AdminSetting } from "@/services/adminSettingsApi";

export function SettingsPage() {
  const { account } = useAuth();
  const permissions = account?.permissions ?? [];
  const canRead = permissions.includes("settings.read");
  const canManageDelivery = permissions.includes("delivery_zones.manage");
  const canManagePos = permissions.includes("pos_terminals.manage");

  const [settings, setSettings] = useState<AdminSetting[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(canRead);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchAdminSettings();
      setSettings(result.settings);
      setCanManage(result.canManage);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canRead) void load();
  }, [canRead, load]);

  function handleSaved(next: AdminSetting[]) {
    setSettings(next);
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store administration"
        title="Settings"
        description={
          canRead && !canManage && !loading
            ? "You can view these settings. Only a Super Admin can change them."
            : "Store details, features, payments and delivery fees."
        }
      />

      {canRead && error && (
        <Card>
          <p className="text-sm text-danger" role="alert">{error}</p>
          <Button className="mt-3" onClick={() => void load()} variant="outline">Retry</Button>
        </Card>
      )}

      {canRead && loading && (
        <p className="text-sm text-muted" role="status">Loading settings...</p>
      )}

      {canRead && !loading && !error && (
        <>
          <StoreProfileSettings canManage={canManage} onSaved={handleSaved} settings={settings} />
          <FeatureSettings canManage={canManage} onSaved={handleSaved} settings={settings} />
          <PaymentSettings canManage={canManage} onSaved={handleSaved} settings={settings} />
          <PaymentSettings canManage={canManage} group="orders" onSaved={handleSaved} settings={settings} />
          {canManage && <EmailSettings />}
        </>
      )}

      {canManageDelivery && <DeliverySettings />}

      {canManagePos && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">POS terminals</h2>
            <p className="text-sm text-muted">The shop&apos;s card machines, picked by staff when a customer pays by POS.</p>
          </div>
          <Link className="inline-flex min-h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:bg-surface" href="/admin/settings/pos">
            Manage terminals
          </Link>
        </Card>
      )}

      {canRead && (
        <p className="text-sm text-muted">
          Every change to these settings is kept in the{" "}
          <Link className="font-semibold text-brand-copper" href="/admin/settings/audit-log">audit log</Link>.
        </p>
      )}
    </div>
  );
}
