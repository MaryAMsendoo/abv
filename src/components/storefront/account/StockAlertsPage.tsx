"use client";

/* eslint-disable @next/next/no-img-element -- small product photos from the shop's own storage */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { fetchStockAlertDetails, removeStockAlert, type StockAlertDetails } from "@/services/storefrontApi";

/** The sold-out pieces the customer asked to hear about, with a way to stop waiting. */
export function StockAlertsPage() {
  const toast = useToast();
  const [alerts, setAlerts] = useState<StockAlertDetails[] | null>(null);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");

  useEffect(() => {
    let active = true;
    fetchStockAlertDetails()
      .then((list) => {
        if (active) setAlerts(list);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Your alerts didn't load. Refresh to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function stop(alert: StockAlertDetails) {
    setRemoving(alert.variantId);
    try {
      await removeStockAlert(alert.variantId);
      setAlerts((list) => (list ?? []).filter((entry) => entry.variantId !== alert.variantId));
      toast(`You won't be emailed about ${alert.productName}`);
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "That alert wasn't removed. Try again.");
    } finally {
      setRemoving("");
    }
  }

  return (
    <div className="grid gap-6">
      <PageHeading
        description="Sold-out pieces you asked about. We email you once when each is back, then it leaves this list."
        eyebrow="My shopping"
        title="Back-in-stock alerts"
      />

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      {alerts === null ? (
        !error && (
          <p className="text-sm text-muted" role="status">
            Loading your alerts…
          </p>
        )
      ) : alerts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-6 py-10 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-surface text-muted">
            <Icon className="size-6" name="bell" />
          </span>
          <h2 className="text-base font-semibold text-foreground">No alerts yet</h2>
          <p className="max-w-sm text-sm text-muted">
            When a size or colour you like is sold out, tap &quot;Tell me when it&apos;s back&quot; on the product and it
            appears here.
          </p>
          <ButtonLink href="/shop" variant="secondary">
            Browse the shop
          </ButtonLink>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-white">
          {alerts.map((alert) => {
            const options = Object.entries(alert.options);
            return (
              <li className="flex items-center gap-4 p-4" key={alert.variantId}>
                <Link
                  className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface"
                  href={`/products/${alert.productSlug}`}
                >
                  {alert.imageUrl ? (
                    <img alt="" className="size-full object-cover" loading="lazy" src={alert.imageUrl} />
                  ) : (
                    <Icon className="size-5 text-muted" name="package" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link className="font-medium text-foreground hover:text-brand-copper" href={`/products/${alert.productSlug}`}>
                    {alert.productName}
                  </Link>
                  {options.length > 0 && (
                    <p className="text-xs text-muted">{options.map(([name, value]) => `${name}: ${value}`).join(" · ")}</p>
                  )}
                  <p className="text-xs text-muted">
                    Waiting since {new Date(alert.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium" })}
                  </p>
                </div>
                <button
                  className="min-h-9 shrink-0 rounded-full border border-border px-3 text-sm font-medium text-foreground hover:border-danger hover:text-danger disabled:opacity-50"
                  disabled={removing === alert.variantId}
                  onClick={() => void stop(alert)}
                  type="button"
                >
                  {removing === alert.variantId ? "Removing…" : "Stop alert"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
