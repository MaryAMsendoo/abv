"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { requestPasswordReset } from "@/services/authApi";

export function ForgotPasswordPage() {
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setSubmitting(true);
    try {
      setMessage(await requestPasswordReset(email));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-[60vh] w-full max-w-xl content-center gap-6 px-4 py-12" id="main-content">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-copper">Your account</p>
        <h1 className="mt-2 text-3xl font-semibold text-foreground">Forgot your password?</h1>
      </header>

      <Card>
        {message ? (
          <div className="grid gap-4 text-sm leading-6 text-muted" role="status">
            <p>{message}</p>
            <p>Didn&apos;t get it? Check your spam folder, or try again in a minute.</p>
            <Link className="font-semibold text-brand-copper underline" href="/login">
              Back to log in
            </Link>
          </div>
        ) : (
          <form className="grid gap-4" onSubmit={submit}>
            <p className="text-sm leading-6 text-muted">
              Enter the email you use to log in. We&apos;ll send you a link to choose a new password.
            </p>
            <Input
              autoComplete="email"
              id="forgot-email"
              label="Email address"
              name="email"
              placeholder="you@example.com"
              required
              type="email"
            />
            {error && (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            <Button disabled={submitting} type="submit">
              {submitting ? "Sending..." : "Send reset link"}
            </Button>
            <Link className="text-center text-sm font-semibold text-foreground underline underline-offset-4" href="/login">
              Back to log in
            </Link>
          </form>
        )}
      </Card>
    </main>
  );
}
