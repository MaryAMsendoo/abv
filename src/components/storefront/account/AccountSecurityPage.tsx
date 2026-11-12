"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { SignedInDevices } from "@/components/account/SignedInDevices";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { changePassword } from "@/services/storefrontApi";

/** Change the password, and see or sign out the devices signed in to this account. */
export function AccountSecurityPage() {
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [devicesKey, setDevicesKey] = useState(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!current) {
      setError("Enter your current password.");
      return;
    }
    if (next.length < 8) {
      setError("Choose a new password of at least 8 characters.");
      return;
    }
    if (next === current) {
      setError("Choose a new password that's different from the current one.");
      return;
    }
    if (next !== confirm) {
      setError("The new passwords don't match.");
      return;
    }
    setSaving(true);
    try {
      await changePassword(current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      // Other devices were signed out: show the updated list.
      setDevicesKey((key) => key + 1);
      toast("Password changed. Other devices were signed out.");
    } catch (changeError) {
      setError(changeError instanceof Error ? changeError.message : "Your password wasn't changed. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const type = show ? "text" : "password";

  return (
    <div className="grid gap-6">
      <PageHeading
        description="Keep your account safe: change your password and check where you're signed in."
        eyebrow="Settings"
        title="Password & security"
      />

      <form className="rounded-lg border border-border bg-white p-5 sm:p-6" noValidate onSubmit={submit}>
        <h2 className="text-lg font-semibold text-foreground">Change password</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          You stay signed in here; every other device is signed out, and we email you to confirm the change.
        </p>
        <div className="mt-5 grid max-w-md gap-4">
          <Input
            autoComplete="current-password"
            id="security-current-password"
            label="Current password"
            maxLength={128}
            onChange={(event) => setCurrent(event.target.value)}
            type={type}
            value={current}
          />
          <Input
            autoComplete="new-password"
            id="security-new-password"
            label="New password (at least 8 characters)"
            maxLength={128}
            onChange={(event) => setNext(event.target.value)}
            type={type}
            value={next}
          />
          <Input
            autoComplete="new-password"
            id="security-confirm-password"
            label="Confirm new password"
            maxLength={128}
            onChange={(event) => setConfirm(event.target.value)}
            type={type}
            value={confirm}
          />
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              checked={show}
              className="size-4 accent-[var(--brand-copper)]"
              id="security-show-passwords"
              onChange={(event) => setShow(event.target.checked)}
              type="checkbox"
            />
            Show passwords
          </label>
        </div>
        {error && (
          <p className="mt-4 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Button disabled={saving} type="submit" variant="secondary">
            {saving ? "Changing…" : "Change password"}
          </Button>
          <Link className="text-sm font-medium text-brand-copper hover:underline" href="/forgot-password">
            Forgot your current password?
          </Link>
        </div>
      </form>

      <SignedInDevices key={devicesKey} />
    </div>
  );
}
