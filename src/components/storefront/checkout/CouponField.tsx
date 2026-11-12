"use client";

import { useState } from "react";
import { formatNaira } from "@/lib/currency";

export type AppliedCoupon = { code: string; description: string; discountKobo: number };

type CouponFieldProps = {
  applied: AppliedCoupon | null;
  onApply: (code: string) => Promise<void>;
  onRemove: () => void;
  disabled?: boolean;
};

/**
 * "Have a coupon code?" box in the order summary. Not a <form>: it sits inside
 * the checkout form, and a form inside a form makes Apply submit the page.
 */
export function CouponField({ applied, onApply, onRemove, disabled }: CouponFieldProps) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (!code.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await onApply(code.trim());
      setCode("");
    } catch (applyError) {
      setError(applyError instanceof Error ? applyError.message : "That code didn't work.");
    } finally {
      setBusy(false);
    }
  }

  if (applied) {
    return (
      <div className="mt-5 flex flex-wrap items-start justify-between gap-3 rounded-md border border-success/30 bg-success/5 px-3 py-2 text-sm">
        <div>
          <p className="font-semibold text-foreground">
            <span className="font-mono">{applied.code}</span> applied: {formatNaira(applied.discountKobo / 100)} off
          </p>
          {applied.description && <p className="text-xs text-muted">{applied.description}</p>}
        </div>
        <button
          className="text-xs font-semibold text-brand-copper underline underline-offset-4"
          disabled={disabled}
          onClick={onRemove}
          type="button"
        >
          Remove
        </button>
      </div>
    );
  }

  return (
    <div className="mt-5 grid gap-2">
      <label className="text-sm font-medium text-foreground" htmlFor="checkout-coupon">
        Coupon code
      </label>
      <div className="flex gap-2">
        <input
          autoCapitalize="characters"
          autoComplete="off"
          className="min-h-11 w-full min-w-0 rounded-md border border-border bg-white px-3 font-mono text-sm uppercase"
          id="checkout-coupon"
          maxLength={30}
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={(event) => {
            // Enter applies the code instead of placing the order.
            if (event.key === "Enter") {
              event.preventDefault();
              void submit();
            }
          }}
          placeholder="e.g. VERA10"
          value={code}
        />
        <button
          className="min-h-11 shrink-0 rounded-md border border-border px-4 text-sm font-semibold text-foreground hover:border-brand-copper hover:text-brand-copper disabled:opacity-50"
          disabled={busy || disabled || !code.trim()}
          onClick={() => void submit()}
          type="button"
        >
          {busy ? "Checking…" : "Apply"}
        </button>
      </div>
      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
