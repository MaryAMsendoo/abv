"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { useAuth } from "@/context/auth-context";
import { usePublicSettings } from "@/lib/public-settings";

const DISMISSED_KEY = "abv-welcome-dismissed";
const HAS_ACCOUNT_KEY = "abv-has-account";
const DELAY_MS = 6000;

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return true; // Storage blocked: don't keep showing it.
  }
}

/**
 * A polite welcome for first-time visitors: the welcome code from Settings,
 * a Copy button and a close button. Never shown to signed-in shoppers,
 * anyone who has had an account on this device, on checkout, or again
 * after it is closed. The server only accepts the code on a first order.
 */
export function WelcomeOffer() {
  const { welcome_coupon_code: code } = usePublicSettings();
  const { account, loading } = useAuth();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const allowed = Boolean(code) && !loading && !account && !pathname.startsWith("/checkout");

  useEffect(() => {
    if (!allowed || readFlag(DISMISSED_KEY) || readFlag(HAS_ACCOUNT_KEY)) return;
    const timer = setTimeout(() => setVisible(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, [allowed]);

  function close() {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISSED_KEY, new Date().toISOString());
    } catch {
      // Nothing to remember it with.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (!visible || !allowed) return null;
  return (
    <aside
      aria-labelledby="welcome-offer-title"
      className="fixed inset-x-3 z-50 mx-auto max-w-sm rounded-xl border border-brand-copper/25 bg-white p-4 shadow-xl shadow-black/15 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] motion-safe:animate-[abv-welcome-in_400ms_cubic-bezier(0.23,1,0.32,1)] md:inset-x-auto md:bottom-6 md:left-6"
    >
      <button
        aria-label="Close the welcome offer"
        className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
        onClick={close}
        type="button"
      >
        <Icon className="size-4" name="close" />
      </button>
      <div className="flex gap-3 pr-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-copper/10 text-brand-copper">
          <Icon className="size-5" name="tag" />
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground" id="welcome-offer-title">
            Welcome to Attractions by Vera
          </p>
          <p className="mt-0.5 text-xs leading-5 text-muted">A little gift for your first order. Use this code at checkout:</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="flex-1 rounded-md border border-dashed border-brand-copper/50 bg-brand-copper/5 px-3 py-2 text-center font-mono text-sm font-semibold tracking-wider text-brand-copper">
          {code}
        </span>
        <button
          className="min-h-10 rounded-md bg-foreground px-4 text-sm font-semibold text-white hover:bg-foreground/90"
          onClick={() => void copy()}
          type="button"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </aside>
  );
}
