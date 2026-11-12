"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { dismissMarketingInvite, fetchEmailPreferences, setMarketingEmails } from "@/services/messagesApi";

/**
 * Asked once: would the customer like offers by email? Customers who joined
 * before this existed never agreed to them, so nothing is sent until they say yes.
 */
export function OffersInvite() {
  const toast = useToast();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetchEmailPreferences()
      .then((preferences) => {
        if (active) setShow(!preferences.asked && !preferences.marketingOptIn);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!show) return null;

  async function answer(yes: boolean) {
    setBusy(true);
    try {
      if (yes) {
        await setMarketingEmails(true);
        toast("You're in: we'll email you our offers and new arrivals");
      } else {
        await dismissMarketingInvite();
      }
      setShow(false);
    } catch {
      toast("That wasn't saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="offers-invite-heading"
      className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-brand-copper/40 bg-brand-copper/5 p-5"
    >
      <div className="max-w-xl">
        <h2 className="text-base font-semibold text-foreground" id="offers-invite-heading">
          Get our offers first?
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Sales, new arrivals and coupon codes by email, a few times a month at most. Turn it off any time in Email
          preferences.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => void answer(true)} variant="secondary">
          Yes, send me offers
        </Button>
        <Button disabled={busy} onClick={() => void answer(false)} variant="outline">
          Not now
        </Button>
      </div>
    </section>
  );
}
