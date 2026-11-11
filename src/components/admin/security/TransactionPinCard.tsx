"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PinInput } from "@/components/ui/PinInput";
import { setTransactionPin, type MfaStatus } from "@/services/mfaApi";
import { api } from "@/lib/api";

import { useNoticeToast } from "@/components/ui/Toast";
/** Same rules as the server (weakPinReason), checked here for a quick answer. */
function weakPinReason(pin: string): string | undefined {
  if (!/^[0-9]{6}$/.test(pin)) return "The PIN must be exactly 6 digits.";
  const digits = [...pin].map(Number);
  if (new Set(digits).size < 3) return "Use at least 3 different digits, not something like 111111 or 121212.";
  const steps = digits.slice(1).map((digit, index) => (digit - digits[index]! + 10) % 10);
  if (steps.every((step) => step === 1) || steps.every((step) => step === 9)) return "Avoid digits in a row like 123456.";
  return undefined;
}

type Step = "pin" | "confirm" | "code";

const STEPS: { id: Step; title: string; hint: string }[] = [
  { id: "pin", title: "Choose a 6-digit PIN", hint: "Avoid easy PINs like 123456, 111111 or your birthday." },
  { id: "confirm", title: "Type it again", hint: "Enter the same 6 digits to make sure there's no typo." },
  { id: "code", title: "Confirm with your app", hint: "Enter the 6-digit code from your authenticator app." },
];

/**
 * Setting or changing the PIN, one step at a time in a dialog. Each step
 * moves on by itself when its 6 boxes are filled.
 */
function PinDialog({ changing, onClose, onSaved }: { changing: boolean; onClose: () => void; onSaved: () => void }) {
  const [step, setStep] = useState<Step>("pin");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Escape closes; the page behind doesn't scroll while the dialog is open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  function choosePin(value: string) {
    const weak = weakPinReason(value);
    if (weak) {
      setError(weak);
      setPin("");
      return;
    }
    setError("");
    setStep("confirm");
  }

  function confirm(value: string) {
    if (value !== pin) {
      setError("The two PINs don't match. Choose your PIN again.");
      setPin("");
      setConfirmPin("");
      setStep("pin");
      return;
    }
    setError("");
    setStep("code");
  }

  async function save(value: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await setTransactionPin(pin, value.trim());
      onSaved();
    } catch (saveError) {
      setCode("");
      setError(saveError instanceof Error ? saveError.message : "The PIN couldn't be saved.");
    } finally {
      setBusy(false);
    }
  }

  const index = STEPS.findIndex((entry) => entry.id === step);
  const current = STEPS[index]!;

  return (
    <div aria-labelledby="pin-dialog-title" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog">
      <button aria-label="Close" className="absolute inset-0 bg-black/50" onClick={onClose} tabIndex={-1} type="button" />
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-copper">
              {changing ? "Change PIN" : "Set your PIN"} · Step {index + 1} of 3
            </p>
            <h2 className="mt-1 text-xl font-semibold text-foreground" id="pin-dialog-title">
              {current.title}
            </h2>
          </div>
          <button
            aria-label="Close"
            className="grid size-9 place-items-center rounded-full text-xl text-muted hover:bg-surface hover:text-foreground"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        <div aria-hidden="true" className="mt-4 grid grid-cols-3 gap-1.5">
          {STEPS.map((entry, position) => (
            <span className={`h-1 rounded-full ${position <= index ? "bg-brand-copper" : "bg-border"}`} key={entry.id} />
          ))}
        </div>

        <p className="mt-5 text-sm leading-6 text-muted">{current.hint}</p>

        <div className="mt-4">
          {step === "pin" && (
            <PinInput
              autoFocus
              id="pin-new"
              invalid={Boolean(error)}
              label="New PIN"
              masked
              onChange={(value) => {
                setPin(value);
                if (error) setError("");
              }}
              onComplete={choosePin}
              value={pin}
            />
          )}
          {step === "confirm" && (
            <PinInput autoFocus id="pin-confirm" label="Confirm PIN" masked onChange={setConfirmPin} onComplete={confirm} value={confirmPin} />
          )}
          {step === "code" && (
            <PinInput
              autoFocus
              disabled={busy}
              id="pin-code"
              invalid={Boolean(error)}
              label="Authenticator code"
              onChange={(value) => {
                setCode(value);
                if (error) setError("");
              }}
              onComplete={(value) => void save(value)}
              value={code}
            />
          )}
        </div>

        {error && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        {busy && (
          <p className="mt-3 text-sm text-muted" role="status">
            Saving…
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-between gap-3">
          {index > 0 ? (
            <Button
              disabled={busy}
              onClick={() => {
                setError("");
                if (step === "confirm") {
                  setConfirmPin("");
                  setPin("");
                  setStep("pin");
                } else {
                  setCode("");
                  setConfirmPin("");
                  setStep("confirm");
                }
              }}
              variant="outline"
            >
              Back
            </Button>
          ) : (
            <span />
          )}
          <Button disabled={busy} onClick={onClose} variant="outline">
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * The transaction PIN: signs in on devices you've used within 30 days, and
 * approves each money or staff action. Setting or changing it needs a code
 * from the authenticator app.
 */
export function TransactionPinCard({ status, onSaved }: { status: MfaStatus; onSaved: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useNoticeToast();
  // PIN-only sign-in on this browser, until 24 hours after the last full sign-in.
  const [quickUntil, setQuickUntil] = useState<Date | null>(null);

  useEffect(() => {
    let active = true;
    api<{ data: { available: boolean; expiresAt?: string } }>("/auth/quick")
      .then(({ data }) => {
        if (active) setQuickUntil(data.available && data.expiresAt ? new Date(data.expiresAt) : null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function forgetDevice() {
    await api("/auth/quick", { method: "DELETE" }).catch(() => undefined);
    setQuickUntil(null);
    setNotice("This device is forgotten: the next sign-in here needs your email and password.");
  }

  const locked = status.pinLockedUntil ? new Date(status.pinLockedUntil) : null;

  return (
    <Card className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Transaction PIN</h2>
        <Badge tone={locked ? "danger" : status.pinSet ? "success" : "warning"}>
          {locked ? "Locked" : status.pinSet ? "Set" : "Not set"}
        </Badge>
      </div>
      <ul className="grid gap-1 text-sm leading-6 text-muted">
        <li>• Signing in on a device you&apos;ve used in the last 30 days asks for the PIN instead of the app code.</li>
        <li>• A new device, or more than 30 days away, still asks for the code from your authenticator app.</li>
        <li>• Each refund, transfer approval, money setting or staff change asks for the PIN.</li>
        <li>• After you sign in fully, this device signs in with the PIN alone for the next 24 hours.</li>
      </ul>
      {quickUntil && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-subtle px-3 py-2 text-sm">
          <span className="text-foreground">
            PIN-only sign-in is on for this device until{" "}
            {quickUntil.toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })}.
          </span>
          <button
            className="font-semibold text-brand-copper underline underline-offset-4"
            onClick={() => void forgetDevice()}
            type="button"
          >
            Forget this device
          </button>
        </div>
      )}
      {locked && (
        <p className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          Too many wrong PINs. It unlocks at{" "}
          {locked.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}; until then use the
          authenticator code, or set a new PIN.
        </p>
      )}
      {notice && <p className="text-sm text-success" role="status">{notice}</p>}
      <div>
        <Button
          onClick={() => {
            setOpen(true);
            setNotice("");
          }}
          variant={status.pinSet ? "outline" : "primary"}
        >
          {status.pinSet ? "Change PIN" : "Set your PIN"}
        </Button>
      </div>

      {open && (
        <PinDialog
          changing={status.pinSet}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            setNotice(status.pinSet ? "PIN changed." : "PIN set. You'll use it from your next sign-in on this device.");
            void onSaved();
          }}
        />
      )}
    </Card>
  );
}
