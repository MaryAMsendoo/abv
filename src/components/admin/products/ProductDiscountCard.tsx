"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import { endProductDiscount, setProductDiscount, type AdminProductDetail } from "@/services/catalogApi";

/** yyyy-mm-dd in the browser's time zone. */
function dateInput(value: Date): string {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/** The same price rule as the server: whole percent off, rounded to whole naira. */
function salePriceKobo(priceKobo: number, percent: number): number {
  return Math.round((priceKobo * (100 - percent)) / 10_000) * 100;
}

/**
 * Super Admin only (products.discount): put a product on sale for a limited
 * time. Shoppers see the sale price, the regular price crossed out, and how
 * many days are left. The cart, coupons and checkout all use the sale price.
 */
export function ProductDiscountCard({
  product,
  onSaved,
}: {
  product: AdminProductDetail;
  onSaved: (message: string) => Promise<void>;
}) {
  const confirm = useConfirm();
  const current = product.discount ?? null;
  const today = dateInput(new Date());
  const [percent, setPercent] = useState(current ? String(current.percent) : "10");
  const [startDate, setStartDate] = useState(current?.startsAt ? dateInput(new Date(current.startsAt)) : today);
  const [endDate, setEndDate] = useState(
    current ? dateInput(new Date(current.endsAt)) : dateInput(new Date(Date.now() + 7 * 86_400_000)),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const percentNumber = Number(percent);
  const validPercent = Number.isInteger(percentNumber) && percentNumber >= 1 && percentNumber <= 90;
  const base = Number(product.basePriceKobo);
  const daysLong =
    startDate && endDate
      ? Math.round((Date.parse(`${endDate}T00:00:00`) - Date.parse(`${startDate}T00:00:00`)) / 86_400_000) + 1
      : 0;

  async function save() {
    setError("");
    if (!validPercent) {
      setError("Enter a whole percent from 1 to 90.");
      return;
    }
    if (!endDate || endDate < today) {
      setError("Choose an end date from today on.");
      return;
    }
    if (startDate && startDate > endDate) {
      setError("The sale must end on or after the day it starts.");
      return;
    }
    // A sale runs to the end of its last day; one starting today starts now.
    const startsAt = !startDate || startDate <= today ? null : new Date(`${startDate}T00:00:00`).toISOString();
    const endsAt = new Date(`${endDate}T23:59:59`).toISOString();
    setSaving(true);
    try {
      await setProductDiscount(product.id, { percent: percentNumber, startsAt, endsAt });
      await onSaved(
        startsAt
          ? `${percentNumber}% off is scheduled to start on ${startDate}.`
          : `${percentNumber}% off is live in the shop until ${endDate}.`,
      );
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The discount couldn't be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function end() {
    const ok = await confirm({
      title: "End this sale?",
      description: `${product.name} goes back to its regular price straight away.`,
      confirmLabel: "End sale",
    });
    if (!ok) return;
    setSaving(true);
    setError("");
    try {
      await endProductDiscount(product.id);
      await onSaved("The sale has ended. The regular price is back.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The sale couldn't be ended.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Discount</h2>
          <p className="mt-1 text-sm text-muted">
            Put this product on sale for a limited time. Only Super Admins see this.
          </p>
        </div>
        {current &&
          (current.active ? (
            <Badge tone="success">On sale · ends {formatDateTime(current.endsAt)}</Badge>
          ) : new Date(current.endsAt).getTime() > Date.now() ? (
            <Badge tone="warning">Starts {formatDateTime(current.startsAt ?? current.endsAt)}</Badge>
          ) : (
            <Badge tone="neutral">Ended</Badge>
          ))}
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-3">
        <Input
          id="discount-percent"
          inputMode="numeric"
          label="Percent off"
          max="90"
          min="1"
          onChange={(event) => setPercent(event.target.value)}
          step="1"
          type="number"
          value={percent}
        />
        <Input
          id="discount-start"
          label="Starts"
          min={today}
          onChange={(event) => setStartDate(event.target.value)}
          type="date"
          value={startDate}
        />
        <Input
          id="discount-end"
          label="Ends (end of the day)"
          min={startDate || today}
          onChange={(event) => setEndDate(event.target.value)}
          type="date"
          value={endDate}
        />
      </div>

      {validPercent && (
        <p className="mt-4 text-sm text-muted">
          Shoppers pay{" "}
          <span className="font-semibold text-brand-copper">{formatNaira(salePriceKobo(base, percentNumber) / 100)}</span>{" "}
          instead of <span className="line-through">{formatNaira(base / 100)}</span>
          {product.variants.some((variant) => variant.priceOverrideKobo) && " (options with their own price get the same percent off)"}
          {daysLong > 0 && `, for ${daysLong} ${daysLong === 1 ? "day" : "days"}`}.
        </p>
      )}
      {error && (
        <p className="mt-4 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap justify-end gap-3">
        {current && new Date(current.endsAt).getTime() > Date.now() && (
          <Button disabled={saving} onClick={() => void end()} variant="outline">
            End sale
          </Button>
        )}
        <Button disabled={saving} onClick={() => void save()}>
          {saving ? "Saving…" : current ? "Update discount" : "Start discount"}
        </Button>
      </div>
    </Card>
  );
}
