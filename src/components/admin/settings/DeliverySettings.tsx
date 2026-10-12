"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAdminState } from "@/context/AdminState";

function feeError(value: string) {
  const trimmed = value.trim();

  if (!trimmed) return "Enter a delivery fee, or 0 for free delivery.";

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed)) return "Digits only, for example 2500.";
  if (parsed < 0) return "The delivery fee cannot be negative.";
  if (!Number.isInteger(parsed)) return "Use whole naira, without decimals.";

  return "";
}

export function DeliverySettings() {
  const { settings, updateSettings } = useAdminState();
  const [fee, setFee] = useState(String(settings.deliveryFee));
  const [touched, setTouched] = useState(false);
  const [attempted, setAttempted] = useState(false);

  const error = feeError(fee);
  const shownError = touched || attempted ? error || undefined : undefined;
  const dirty = fee.trim() !== String(settings.deliveryFee);
  const savedValue = Number.isFinite(Number(fee.trim())) ? Number(fee.trim()) : settings.deliveryFee;

  function save(event: React.FormEvent) {
    event.preventDefault();
    setAttempted(true);

    if (error) return;

    const next = Math.round(savedValue);

    setFee(String(next));
    updateSettings({ deliveryFee: next });
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Currency and delivery</h2>
        {dirty && <Badge tone="warning">Unsaved changes</Badge>}
      </div>

      <div className="mt-5 grid gap-5">
        <div className="grid gap-1.5">
          <Input
            disabled
            id="settings-currency"
            label="Currency"
            readOnly
            value={settings.currency}
          />
          <p className="text-xs leading-5 text-muted">
            NGN is the only currency this prototype stocks: every price, order total and figure on
            the reports page is naira, so there is nothing to switch.
          </p>
        </div>

        <form className="grid gap-5" onSubmit={save}>
          <Input
            error={shownError}
            id="settings-delivery-fee"
            inputMode="numeric"
            label="Delivery fee (NGN)"
            onBlur={() => setTouched(true)}
            onChange={(event) => setFee(event.target.value)}
            required
            value={fee}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">Save delivery fee</Button>
            <Button
              disabled={!dirty}
              onClick={() => {
                setFee(String(settings.deliveryFee));
                setTouched(false);
                setAttempted(false);
              }}
              variant="outline"
            >
              Discard changes
            </Button>
          </div>
        </form>
      </div>

      <p className="mt-5 text-xs leading-5 text-muted">
        This admin number does not change storefront checkout: the sample orders each carry their
        own recorded delivery fee, and the storefront prices delivery from its own constant.
      </p>
    </Card>
  );
}
