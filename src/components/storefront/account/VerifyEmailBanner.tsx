"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/auth-context";
import { requestVerificationEmail } from "@/services/authApi";

/** Asks a signed-in customer to confirm their email, with a resend button. */
export function VerifyEmailBanner() {
  const { account, setAccount } = useAuth();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  if (!account || account.emailVerified !== false) return null;

  async function resend() {
    if (!account) return;
    setSending(true);
    setMessage("");
    try {
      const status = await requestVerificationEmail();
      if (status === "already_verified") {
        setAccount({ ...account, emailVerified: true });
        return;
      }
      setMessage(`Sent. Check ${account.email}, including spam. The link expires in 48 hours.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't send the link. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      aria-label="Confirm your email"
      className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-brand-copper/40 bg-brand-copper/5 p-5"
    >
      <div className="max-w-xl">
        <h2 className="text-base font-semibold text-foreground">Please confirm your email</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          We sent a link to {account.email}. Confirming it means your order updates reach you and you can
          reset your password if you ever need to.
        </p>
        {message && (
          <p className="mt-2 text-sm text-foreground" role="status">
            {message}
          </p>
        )}
      </div>
      <Button disabled={sending} onClick={() => void resend()} variant="outline">
        {sending ? "Sending..." : "Resend link"}
      </Button>
    </section>
  );
}
