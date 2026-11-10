"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { PinInput } from "@/components/ui/PinInput";
import { ApiError } from "@/lib/api";
import { verifyMfaCode, verifyTransactionPin } from "@/services/mfaApi";

type StepUp = <T>(action: () => Promise<T>) => Promise<T>;

const StepUpContext = createContext<StepUp | null>(null);

type Mode = "closed" | "pin" | "code" | "setup";

/**
 * Money and staff actions need a fresh approval. Wrap them with
 * useStepUp(): when the server asks, a small dialog collects the
 * transaction PIN (or the authenticator code), then the action runs again.
 * With a PIN set, every action asks; without one, a code counts for 15
 * minutes. If two-step login isn't set up, the dialog points to Security.
 */
export function StepUpProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("closed");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [useRecovery, setUseRecovery] = useState(false);
  const pending = useRef<{ resolve: () => void; reject: (reason: unknown) => void } | null>(null);

  const ask = useCallback(
    (first: "pin" | "code") =>
      new Promise<void>((resolve, reject) => {
        pending.current = { resolve, reject };
        setValue("");
        setError("");
        setUseRecovery(false);
        setMode(first);
      }),
    [],
  );

  const stepUp: StepUp = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      try {
        return await action();
      } catch (error) {
        if (error instanceof ApiError && error.code === "MFA_SETUP_REQUIRED") {
          setMode("setup");
          throw error;
        }
        if (!(error instanceof ApiError) || (error.code !== "MFA_REQUIRED" && error.code !== "PIN_REQUIRED")) throw error;
        await ask(error.code === "PIN_REQUIRED" ? "pin" : "code");
        return action();
      }
    },
    [ask],
  );

  async function submit(typed?: string) {
    const entered = (typed ?? value).trim();
    if (busy || entered.length < 6) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "pin") await verifyTransactionPin(entered);
      else await verifyMfaCode(entered);
      setMode("closed");
      pending.current?.resolve();
      pending.current = null;
    } catch (submitError) {
      // A locked PIN can't be used for a while: offer the code straight away.
      if (submitError instanceof ApiError && submitError.code === "PIN_LOCKED") {
        setMode("code");
        setValue("");
      }
      setValue("");
      setError(submitError instanceof Error ? submitError.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    setMode("closed");
    pending.current?.reject(new Error("Cancelled: nothing was changed."));
    pending.current = null;
  }

  const isPin = mode === "pin";

  return (
    <StepUpContext.Provider value={stepUp}>
      {children}
      {mode !== "closed" && (
        <div
          aria-labelledby="step-up-title"
          aria-modal="true"
          className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
          role="dialog"
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
            {mode === "pin" || mode === "code" ? (
              <form
                className="grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                <div>
                  <h2 className="text-lg font-semibold text-foreground" id="step-up-title">
                    {isPin ? "Enter your transaction PIN" : "Confirm it's you"}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    {isPin
                      ? "Your PIN approves this one action."
                      : "Enter the 6-digit code from your authenticator app, or one of your recovery codes."}
                  </p>
                </div>
                {!isPin && useRecovery ? (
                  <input
                    aria-label="Recovery code"
                    autoComplete="one-time-code"
                    autoFocus
                    className="rounded-md border border-border px-3 py-2 text-center font-mono text-lg"
                    maxLength={12}
                    onChange={(event) => setValue(event.target.value)}
                    placeholder="abcde-12345"
                    value={value}
                  />
                ) : (
                  <PinInput
                    autoFocus
                    disabled={busy}
                    id={isPin ? "step-up-pin" : "step-up-code"}
                    invalid={Boolean(error)}
                    key={mode}
                    label={isPin ? "Transaction PIN" : "Authenticator code"}
                    masked={isPin}
                    onChange={(next) => {
                      setValue(next);
                      if (error) setError("");
                    }}
                    onComplete={(full) => void submit(full)}
                    value={value}
                  />
                )}
                {error && <p className="text-sm text-danger" role="alert">{error}</p>}
                <div className="flex flex-wrap gap-3">
                  <Button disabled={busy || value.trim().length < 6} type="submit">
                    {busy ? "Checking…" : "Confirm"}
                  </Button>
                  <Button onClick={cancel} type="button" variant="outline">
                    Cancel
                  </Button>
                </div>
                {isPin ? (
                  <button
                    className="justify-self-start text-xs text-muted underline underline-offset-4"
                    onClick={() => {
                      setMode("code");
                      setValue("");
                      setError("");
                    }}
                    type="button"
                  >
                    Forgot your PIN? Use the authenticator code instead
                  </button>
                ) : (
                  <button
                    className="justify-self-start text-xs text-muted underline underline-offset-4"
                    onClick={() => {
                      setUseRecovery((current) => !current);
                      setValue("");
                      setError("");
                    }}
                    type="button"
                  >
                    {useRecovery ? "Use the authenticator code instead" : "Lost your phone? Use a recovery code"}
                  </button>
                )}
              </form>
            ) : (
              <div className="grid gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-foreground" id="step-up-title">Set up two-step login first</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Refunds, bank transfer approvals, money settings and staff changes need two-step login, then a
                    transaction PIN. It takes about two minutes with an authenticator app on your phone.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    className="inline-flex min-h-10 items-center rounded-md bg-brand-copper px-4 text-sm font-semibold text-white"
                    href="/admin/security"
                    onClick={() => setMode("closed")}
                  >
                    Set it up now
                  </Link>
                  <Button onClick={() => setMode("closed")} variant="outline">Later</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </StepUpContext.Provider>
  );
}

export function useStepUp(): StepUp {
  const value = useContext(StepUpContext);
  // Outside the admin area there is nothing to step up: run the action as is.
  return value ?? ((action) => action());
}
