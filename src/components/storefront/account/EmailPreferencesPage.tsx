"use client";

import { useEffect, useState } from "react";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import { fetchEmailPreferences, setMarketingEmails } from "@/services/messagesApi";

/** What the shop may email the customer about. */
export function EmailPreferencesPage() {
  const { account } = useAuth();
  const toast = useToast();
  const [optIn, setOptIn] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchEmailPreferences()
      .then((preferences) => {
        if (active) setOptIn(preferences.marketingOptIn);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Your preferences didn't load. Refresh to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function toggle() {
    if (optIn === null) return;
    const next = !optIn;
    setSaving(true);
    setError("");
    try {
      const saved = await setMarketingEmails(next);
      setOptIn(saved.marketingOptIn);
      toast(saved.marketingOptIn ? "You'll get our offers and new arrivals" : "You won't get offer emails any more");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "That wasn't saved. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6">
      <PageHeading
        description={`What we send to ${account?.email ?? "your email"}.`}
        eyebrow="Settings"
        title="Email preferences"
      />

      <section className="rounded-lg border border-border bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-foreground" id="offers-label">
              Offers and new arrivals
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-muted" id="offers-description">
              Sales, new pieces and coupon codes, a few times a month at most. You can turn this off here at any time, or
              with the link at the bottom of any offer email.
            </p>
          </div>
          {optIn === null ? (
            <span className="h-7 w-12 shrink-0 animate-pulse rounded-full bg-surface" />
          ) : (
            <button
              aria-checked={optIn}
              aria-describedby="offers-description"
              aria-labelledby="offers-label"
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
                optIn ? "bg-brand-copper" : "bg-border"
              }`}
              disabled={saving}
              id="email-offers-switch"
              onClick={() => void toggle()}
              role="switch"
              type="button"
            >
              <span
                className={`absolute top-1 size-5 rounded-full bg-white shadow transition-transform ${
                  optIn ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          )}
        </div>
        {error && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="rounded-lg border border-border bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-foreground">Order and account emails</h2>
        <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
          Order updates, payment receipts, password and sign-in alerts, and important notices about our service. These
          are always sent, because you need them to shop safely.
        </p>
      </section>
    </div>
  );
}
