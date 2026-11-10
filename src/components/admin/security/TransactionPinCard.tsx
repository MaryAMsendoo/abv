"use client";

import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PinInput } from "@/components/ui/PinInput";
import { setTransactionPin, type MfaStatus } from "@/services/mfaApi";

/** Same rules as the server (weakPinReason), checked here for a quick answer. */
function weakPinReason(pin: string): string | undefined {
  if (!/^[0-9]{6}$/.test(pin)) return "The PIN must be exactly 6 digits.";
  const digits = [...pin].map(Number);
  if (new Set(digits).size < 3) return "Use at least 3 different digits, not something like 111111 or 121212.";
  const steps = digits.slice(1).map((digit, index) => (digit - digits[index]! + 10) % 10);
  if (steps.every((step) => step === 1) || steps.every((step) => step === 9)) return "Avoid digits in a row like 123456.";
  return undefined;
}

/**
 * The transaction PIN: signs in on devices you've used within 30 days, and
 * approves each money or staff action. Setting or changing it needs a code
 * from the authenticator app.
 */
export function TransactionPinCard({ status, onSaved }: { status: MfaStatus; onSaved: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const weak = weakPinReason(pin);
    if (weak) return setError(weak);
    if (pin !== confirmPin) return setError("The two PINs don't match.");
    setBusy(true);
    try {
      await setTransactionPin(pin, code.trim());
      setEditing(false);
      setPin("");
      setConfirmPin("");
      setCode("");
      setNotice(status.pinSet ? "PIN changed." : "PIN set. You'll use it from your next sign-in on this device.");
      await onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The PIN couldn't be saved.");
    } finally {
      setBusy(false);
    }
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
      </ul>
      {locked && (
        <p className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          Too many wrong PINs. It unlocks at{" "}
          {locked.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}; until then use the
          authenticator code, or set a new PIN below.
        </p>
      )}
      {notice && <p className="text-sm text-success" role="status">{notice}</p>}

      {editing ? (
        <form className="grid max-w-md gap-5" onSubmit={(event) => void submit(event)}>
          <div className="grid gap-2">
            <label className="text-sm font-medium text-foreground" htmlFor="pin-new">
              {status.pinSet ? "New PIN" : "Choose a 6-digit PIN"}
            </label>
            <PinInput autoFocus id="pin-new" label="New PIN" masked onChange={setPin} value={pin} />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium text-foreground" htmlFor="pin-confirm">
              Type it again
            </label>
            <PinInput
              id="pin-confirm"
              invalid={confirmPin.length === 6 && confirmPin !== pin}
              label="Confirm PIN"
              masked
              onChange={setConfirmPin}
              value={confirmPin}
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium text-foreground" htmlFor="pin-code">
              Code from your authenticator app
            </label>
            <PinInput id="pin-code" label="Authenticator code" onChange={setCode} value={code} />
          </div>
          <p className="text-xs text-muted">Avoid easy PINs like 123456, 111111 or your birthday.</p>
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy || pin.length < 6 || confirmPin.length < 6 || code.trim().length < 6} type="submit">
              {busy ? "Saving…" : status.pinSet ? "Change PIN" : "Set PIN"}
            </Button>
            <Button onClick={() => setEditing(false)} type="button" variant="outline">
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <Button
            onClick={() => {
              setEditing(true);
              setNotice("");
              setError("");
            }}
            variant={status.pinSet ? "outline" : "primary"}
          >
            {status.pinSet ? "Change PIN" : "Set your PIN"}
          </Button>
        </div>
      )}
    </Card>
  );
}
