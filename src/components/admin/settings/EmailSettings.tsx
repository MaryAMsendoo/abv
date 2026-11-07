"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  fetchTestEmailStatus,
  sendTestEmail,
  type TestEmailStatus,
} from "@/services/adminSettingsApi";

const POLL_MS = 3_000;
const POLL_LIMIT = 20; // about one minute

/** Lets a Super Admin check that the store can send email. */
export function EmailSettings() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState<TestEmailStatus | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function poll(id: string, remaining: number) {
    timer.current = setTimeout(async () => {
      try {
        const next = await fetchTestEmailStatus(id);
        setEmail(next);
        if (next.status === "pending" || next.status === "sending") {
          if (remaining > 0) poll(id, remaining - 1);
          else setTimedOut(true);
        }
      } catch (pollError) {
        setError(pollError instanceof Error ? pollError.message : "Could not check the email.");
      }
    }, POLL_MS);
  }

  async function send() {
    setBusy(true);
    setError("");
    setTimedOut(false);
    try {
      const queued = await sendTestEmail();
      setEmail({
        id: queued.id,
        toEmail: queued.toEmail,
        status: "pending",
        attempts: 0,
        lastError: null,
        createdAt: new Date().toISOString(),
        sentAt: null,
      });
      poll(queued.id, POLL_LIMIT);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Could not send a test email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold text-foreground">Email</h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Customers, vendors and staff receive store emails from here. Send yourself a test to
        check delivery.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button disabled={busy} onClick={() => void send()}>
          {busy ? "Sending..." : "Send me a test email"}
        </Button>
        {email && (
          <Badge
            tone={
              email.status === "sent" ? "success" : email.status === "failed" ? "danger" : "warning"
            }
          >
            {email.status === "sent"
              ? "Delivered to the provider"
              : email.status === "failed"
                ? "Not sent"
                : email.attempts > 1
                  ? "Retrying"
                  : "Queued"}
          </Badge>
        )}
      </div>

      {email && (
        <div className="mt-3 text-sm leading-6 text-muted" role="status">
          {email.status === "sent" && <p>Sent to {email.toEmail}. Check that inbox, including spam.</p>}
          {(email.status === "pending" || email.status === "sending") && !timedOut && (
            <p>Sending to {email.toEmail}. This usually takes under a minute.</p>
          )}
          {timedOut && (
            <p>Still waiting. The email will keep retrying in the background; check back later.</p>
          )}
          {email.lastError && <p className="text-danger">Provider said: {email.lastError}</p>}
        </div>
      )}

      {error && (
        <p className="mt-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </Card>
  );
}
