"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api";
import { verifyMfaCode } from "@/services/mfaApi";

type StepUp = <T>(action: () => Promise<T>) => Promise<T>;

const StepUpContext = createContext<StepUp | null>(null);

/**
 * Money and staff actions need a recent authenticator code. Wrap them with
 * useStepUp(): if the server asks for a code, a small dialog collects it,
 * then the action runs again. If two-step login isn't set up, the dialog
 * points to Security instead.
 */
export function StepUpProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<"closed" | "code" | "setup">("closed");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef<{ resolve: () => void; reject: (reason: unknown) => void } | null>(null);

  const askForCode = useCallback(
    () =>
      new Promise<void>((resolve, reject) => {
        pending.current = { resolve, reject };
        setCode("");
        setError("");
        setMode("code");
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
        if (!(error instanceof ApiError) || error.code !== "MFA_REQUIRED") throw error;
        await askForCode();
        return action();
      }
    },
    [askForCode],
  );

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await verifyMfaCode(code.trim());
      setMode("closed");
      pending.current?.resolve();
      pending.current = null;
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "That code didn't work.");
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    setMode("closed");
    pending.current?.reject(new Error("Cancelled: the code wasn't entered."));
    pending.current = null;
  }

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
            {mode === "code" ? (
              <form
                className="grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                <div>
                  <h2 className="text-lg font-semibold text-foreground" id="step-up-title">Confirm it&apos;s you</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Enter the 6-digit code from your authenticator app. You won&apos;t be asked again for 15 minutes.
                  </p>
                </div>
                <input
                  aria-label="Authenticator code"
                  autoComplete="one-time-code"
                  autoFocus
                  className="rounded-md border border-border px-3 py-2 text-center text-xl tracking-[0.4em] tabular-nums"
                  inputMode="numeric"
                  maxLength={12}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="123456"
                  value={code}
                />
                <p className="text-xs text-muted">Lost your phone? You can type one of your recovery codes instead.</p>
                {error && <p className="text-sm text-danger" role="alert">{error}</p>}
                <div className="flex flex-wrap gap-3">
                  <Button disabled={busy || code.trim().length < 6} type="submit">{busy ? "Checking..." : "Confirm"}</Button>
                  <Button onClick={cancel} type="button" variant="outline">Cancel</Button>
                </div>
              </form>
            ) : (
              <div className="grid gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-foreground" id="step-up-title">Set up two-step login first</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Refunds, bank transfer approvals, money settings and staff changes need two-step login. It takes
                    about two minutes with an authenticator app on your phone.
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
