"use client";

import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { DeliverySettings } from "@/components/admin/settings/DeliverySettings";
import { PreferenceSettings } from "@/components/admin/settings/PreferenceSettings";
import { StoreProfileSettings } from "@/components/admin/settings/StoreProfileSettings";
import { useAdminState } from "@/context/AdminState";

export function SettingsPage() {
  const { settings } = useAdminState();

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store administration"
        title="Settings"
        description="Configure delivery rates for checkout, along with store identity and admin preferences."
      />

      <DataNotice tone="warning">
        Delivery rates are loaded from and saved to the backend. Store profile and preference
        controls on this page are still local admin state and do not update backend settings.
      </DataNotice>

      <StoreProfileSettings />

      <DeliverySettings />

      <div className="grid gap-6 xl:grid-cols-2">
        <PreferenceSettings />
      </div>

      <Card>
        <h2 className="text-lg font-semibold text-foreground">Effective for this session</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Current values held in this browser session for the local-only settings below.
        </p>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Store name
            </dt>
            <dd className="mt-1 text-sm text-foreground">{settings.storeName}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Contact
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {settings.supportEmail} · {settings.supportPhone}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Address
            </dt>
            <dd className="mt-1 text-sm text-foreground">{settings.streetAddress}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Currency
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {settings.currency}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Order notifications
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {settings.orderNotifications ? "Flagged on" : "Flagged off"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Low stock alerts
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {settings.lowStockAlerts ? "Flagged on" : "Flagged off"}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
