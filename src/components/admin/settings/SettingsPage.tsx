"use client";

import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { DeliverySettings } from "@/components/admin/settings/DeliverySettings";
import { PreferenceSettings } from "@/components/admin/settings/PreferenceSettings";
import { StoreProfileSettings } from "@/components/admin/settings/StoreProfileSettings";
import { useAdminState } from "@/context/AdminState";
import { formatNaira } from "@/lib/currency";

export function SettingsPage() {
  const { settings } = useAdminState();

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store administration"
        title="Settings"
        description="Store identity, the delivery fee figure, and two admin preferences. Everything here is a local record for this session."
      />

      <DataNotice tone="warning">
        These values are session-only admin state: a page reload returns them to the seeded copy,
        no notification is ever sent, and no credential, key or payment or gateway integration
        belongs on this page.
      </DataNotice>

      <StoreProfileSettings />

      <div className="grid gap-6 xl:grid-cols-2">
        <DeliverySettings />
        <PreferenceSettings />
      </div>

      <Card>
        <h2 className="text-lg font-semibold text-foreground">Effective for this session</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          What the provider holds right now, after any save above.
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
              Currency and delivery fee
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {settings.currency} · {formatNaira(settings.deliveryFee)}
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
