"use client";

import { PageHeading } from "@/components/ui/PageHeading";
import { DeliverySettings } from "@/components/admin/settings/DeliverySettings";

export function SettingsPage() {
  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store administration"
        title="Settings"
        description="Configure the live delivery rates used to calculate checkout totals."
      />

      <DeliverySettings />
    </div>
  );
}
