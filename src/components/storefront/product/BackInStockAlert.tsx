"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { useAuth } from "@/context/auth-context";
import { addStockAlert, fetchStockAlerts, removeStockAlert } from "@/services/storefrontApi";

/**
 * Under a sold-out option: signed-in shoppers ask for an email when it's
 * back; guests are asked to sign in first (alerts go to their account email).
 */
export function BackInStockAlert({ variantId, slug }: { variantId: string; slug: string }) {
  const { account } = useAuth();
  const [waiting, setWaiting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!account) return;
    let active = true;
    fetchStockAlerts()
      .then((ids) => active && setWaiting(ids.includes(variantId)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [account, variantId]);

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      if (waiting) await removeStockAlert(variantId);
      else await addStockAlert(variantId);
      setWaiting(!waiting);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!account) {
    return (
      <p className="mt-3 rounded-md border border-border bg-surface-subtle p-3 text-sm text-muted">
        Sold out for now.{" "}
        <Link
          className="font-semibold text-brand-copper underline-offset-4 hover:underline"
          href={`/login?returnUrl=${encodeURIComponent(`/products/${slug}`)}`}
        >
          Sign in to get an email when it&apos;s back
        </Link>
      </p>
    );
  }

  return (
    <div className="mt-3 rounded-md border border-border bg-surface-subtle p-3">
      {waiting ? (
        <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-foreground">
          <span className="inline-flex items-center gap-2">
            <Icon className="size-4 text-success" name="check" />
            We&apos;ll email you when it&apos;s back.
          </span>
          <button
            className="text-sm text-muted underline-offset-4 hover:text-foreground hover:underline"
            disabled={busy}
            onClick={() => void toggle()}
            type="button"
          >
            Stop waiting
          </button>
        </p>
      ) : (
        <button
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-white hover:bg-foreground/90 disabled:opacity-60"
          disabled={busy}
          onClick={() => void toggle()}
          type="button"
        >
          <Icon className="size-4" name="megaphone" />
          {busy ? "Saving…" : "Tell me when it's back"}
        </button>
      )}
      {error && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
