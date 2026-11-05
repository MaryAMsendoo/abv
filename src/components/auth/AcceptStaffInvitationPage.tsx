"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { acceptStaffInvitation } from "@/services/staffApi";

export function AcceptStaffInvitationPage({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (token) window.history.replaceState({}, "", window.location.pathname);
  }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This invitation link is missing its setup token.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await acceptStaffInvitation({ token, password });
      setAccepted(true);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The invitation could not be accepted.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-[70vh] w-full max-w-xl content-center gap-6 px-4 py-12">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-copper">
          Staff account
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-foreground">
          {accepted ? "Account set up" : "Accept your invitation"}
        </h1>
      </header>

      <Card>
        {accepted ? (
          <div className="grid gap-4">
            <p className="text-sm leading-6 text-muted">
              Your staff account is ready. Sign in with your invited email and the password you just created.
            </p>
            <Link className="font-semibold text-brand-copper underline" href="/login">
              Go to sign in
            </Link>
          </div>
        ) : (
          <form className="grid gap-4" onSubmit={submit}>
            <p className="text-sm leading-6 text-muted">
              Choose a password to finish setting up your staff account. Invitation links are single-use
              and expire after 24 hours.
            </p>
            {error && (
              <p className="rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            <Input
              autoComplete="new-password"
              id="staff-password"
              label="Password"
              maxLength={128}
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
            <Input
              autoComplete="new-password"
              id="staff-confirm-password"
              label="Confirm password"
              maxLength={128}
              minLength={8}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              type="password"
              value={confirmPassword}
            />
            <Button disabled={submitting || !token} type="submit" variant="secondary">
              {submitting ? "Setting up account…" : "Set up account"}
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
