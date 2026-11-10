"use client";

import { useState } from "react";
import { PinInput } from "@/components/ui/PinInput";
import { api, ApiError } from "@/lib/api";
import type { Account } from "@/context/auth-context";

export type QuickSignInInfo = { fullName: string; emailHint: string };

type Props = {
  info: QuickSignInInfo;
  onSignedIn: (account: Account) => void;
  /** Back to email + password (with a reason to show, if any). */
  onUseFullSignIn: (message?: string) => void;
};

/**
 * Within 24 hours of a full sign-in on this browser, staff sign in again
 * with the PIN alone.
 */
export function QuickPinSignIn({ info, onSignedIn, onUseFullSignIn }: Props) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const firstName = info.fullName.trim().split(/\s+/)[0] || info.fullName;

  async function submit(value: string) {
    if (busy || value.length < 6) return;
    setBusy(true);
    setError("");
    try {
      const { account } = await api<{ account: Account }>("/auth/quick", {
        method: "POST",
        body: JSON.stringify({ pin: value }),
      });
      onSignedIn(account);
    } catch (err) {
      setPin("");
      if (err instanceof ApiError && (err.code === "PIN_LOCKED" || err.code === "QUICK_SIGN_IN_UNAVAILABLE")) {
        onUseFullSignIn(err.message);
        return;
      }
      setError(err instanceof Error ? err.message : "That PIN didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function notMe() {
    // Ends PIN-only sign-in on this browser.
    await api("/auth/quick", { method: "DELETE" }).catch(() => undefined);
    onUseFullSignIn();
  }

  return (
    <div className="mt-7 grid gap-6">
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-full bg-brand-copper/10 text-lg font-semibold text-brand-copper"
        >
          {firstName.charAt(0).toUpperCase()}
        </span>
        <div>
          <h3 className="text-xl font-semibold text-foreground">Welcome back, {firstName}</h3>
          <p className="text-sm text-muted">{info.emailHint}</p>
        </div>
      </div>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(pin);
        }}
      >
        <p className="text-sm leading-6 text-muted">Enter your 6-digit PIN to sign in.</p>
        <PinInput
          autoFocus
          disabled={busy}
          id="quick-pin"
          invalid={Boolean(error)}
          label="Transaction PIN"
          masked
          onChange={(value) => {
            setPin(value);
            if (error) setError("");
          }}
          onComplete={(value) => void submit(value)}
          value={pin}
        />
        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        {busy && (
          <p className="text-sm text-muted" role="status">
            Signing in…
          </p>
        )}
      </form>
      <div className="grid justify-items-start gap-2 text-sm">
        <button
          className="text-muted underline underline-offset-4 hover:text-foreground"
          onClick={() => onUseFullSignIn()}
          type="button"
        >
          Forgot your PIN? Sign in with email and password
        </button>
        <button
          className="text-muted underline underline-offset-4 hover:text-foreground"
          onClick={() => void notMe()}
          type="button"
        >
          Not {firstName}? Use a different account
        </button>
      </div>
    </div>
  );
}
