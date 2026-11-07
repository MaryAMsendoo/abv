"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import { resetPassword, takeTokenFromLink } from "@/services/authApi";

export function ResetPasswordPage() {
  const { setAccount } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Keep the first value: React may run this twice in development, and the
    // first run removes the token from the address bar.
    setToken((current) => current ?? takeTokenFromLink());
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== String(form.get("confirmPassword") ?? "")) {
      setError("The passwords do not match.");
      return;
    }
    if (!token) return;
    setSubmitting(true);
    try {
      await resetPassword(token, password);
      // Every session was signed out, including this one.
      setAccount(null);
      setDone(true);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.code === "INVALID_TOKEN") {
        setLinkInvalid(true);
      } else {
        setError(requestError instanceof Error ? requestError.message : "Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const unusable = linkInvalid || token === "";

  return (
    <main className="mx-auto grid min-h-[60vh] w-full max-w-xl content-center gap-6 px-4 py-12" id="main-content">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-copper">Your account</p>
        <h1 className="mt-2 text-3xl font-semibold text-foreground">
          {done ? "Password changed" : unusable ? "This link can't be used" : "Choose a new password"}
        </h1>
      </header>

      <Card>
        {done ? (
          <div className="grid gap-4 text-sm leading-6 text-muted" role="status">
            <p>
              Your password has been changed and you&apos;ve been signed out on all devices. Log in with your
              new password.
            </p>
            <Link className="font-semibold text-brand-copper underline" href="/login">
              Log in
            </Link>
          </div>
        ) : unusable ? (
          <div className="grid gap-4 text-sm leading-6 text-muted" role="status">
            <p>
              {linkInvalid
                ? "The link has expired or was already used. Reset links work once, for 60 minutes."
                : "The link is incomplete. Open it straight from the email."}
            </p>
            <Link className="font-semibold text-brand-copper underline" href="/forgot-password">
              Send me a new link
            </Link>
          </div>
        ) : (
          <form className="grid gap-4" onSubmit={submit}>
            <Input
              autoComplete="new-password"
              id="reset-password"
              label="New password"
              maxLength={128}
              minLength={8}
              name="password"
              placeholder="At least 8 characters"
              required
              type="password"
            />
            <Input
              autoComplete="new-password"
              id="reset-confirm-password"
              label="Confirm new password"
              maxLength={128}
              minLength={8}
              name="confirmPassword"
              placeholder="Re-enter your new password"
              required
              type="password"
            />
            {error && (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            <Button disabled={submitting || token === null} type="submit">
              {submitting ? "Saving..." : "Change password"}
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
