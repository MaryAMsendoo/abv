"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  confirmEmailVerification,
  requestVerificationEmail,
  takeTokenFromLink,
} from "@/services/authApi";

type State = "checking" | "verified" | "invalid" | "missing" | "error";

export function VerifyEmailPage() {
  const { account, setAccount } = useAuth();
  const [state, setState] = useState<State>("checking");
  const [resendMessage, setResendMessage] = useState("");
  const [resending, setResending] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // Runs once, even when React mounts twice in development.
    if (started.current) return;
    started.current = true;
    const token = takeTokenFromLink();
    if (!token) {
      setState("missing");
      return;
    }
    confirmEmailVerification(token)
      .then(() => setState("verified"))
      .catch((error: unknown) => {
        setState(error instanceof ApiError && error.code === "INVALID_TOKEN" ? "invalid" : "error");
      });
  }, []);

  useEffect(() => {
    if (state === "verified" && account && !account.emailVerified) {
      setAccount({ ...account, emailVerified: true });
    }
  }, [state, account, setAccount]);

  async function resend() {
    setResending(true);
    setResendMessage("");
    try {
      const status = await requestVerificationEmail();
      setResendMessage(
        status === "already_verified"
          ? "Your email is already confirmed."
          : `We've sent a new link to ${account?.email}. It expires in 48 hours.`,
      );
    } catch (error) {
      setResendMessage(error instanceof Error ? error.message : "We couldn't send a new link.");
    } finally {
      setResending(false);
    }
  }

  const title =
    state === "checking"
      ? "Confirming your email..."
      : state === "verified"
        ? "Email confirmed"
        : "This link can't be used";

  return (
    <main className="mx-auto grid min-h-[60vh] w-full max-w-xl content-center gap-6 px-4 py-12" id="main-content">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-copper">Your account</p>
        <h1 className="mt-2 text-3xl font-semibold text-foreground">{title}</h1>
      </header>

      <Card>
        <div className="grid gap-4 text-sm leading-6 text-muted" role="status">
          {state === "checking" && <p>One moment while we check your link.</p>}

          {state === "verified" && (
            <>
              <p>Thank you. We'll send your order updates to this address.</p>
              <Link className="font-semibold text-brand-copper underline" href={account ? "/account" : "/login"}>
                {account ? "Go to my account" : "Log in"}
              </Link>
            </>
          )}

          {(state === "invalid" || state === "missing") && (
            <p>
              {state === "invalid"
                ? "The link has expired or was already used."
                : "The link is incomplete. Open it straight from the email, or ask for a new one."}{" "}
              {account ? "You can get a new link below." : "Log in to get a new link."}
            </p>
          )}

          {state === "error" && <p>Something went wrong on our side. Please open the link again in a moment.</p>}

          {(state === "invalid" || state === "missing") &&
            (account ? (
              <div className="grid gap-2">
                <Button disabled={resending} onClick={() => void resend()} variant="outline">
                  {resending ? "Sending..." : "Send me a new link"}
                </Button>
                {resendMessage && <p>{resendMessage}</p>}
              </div>
            ) : (
              <Link className="font-semibold text-brand-copper underline" href="/login?returnUrl=/account">
                Log in
              </Link>
            ))}
        </div>
      </Card>
    </main>
  );
}
