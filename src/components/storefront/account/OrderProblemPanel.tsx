"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { fetchOrderProblems, reportOrderProblem, type OrderProblems } from "@/services/storefrontApi";

/** For delivered orders: report a problem within the allowed days, and see replies. */
export function OrderProblemPanel({ orderId }: { orderId: string }) {
  const [data, setData] = useState<OrderProblems | null>(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await fetchOrderProblems(orderId));
    } catch {
      setData(null);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit() {
    setSending(true);
    setError("");
    try {
      await reportOrderProblem(orderId, message.trim());
      setSent(true);
      setOpen(false);
      setMessage("");
      await load();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "We couldn't send your report. Try again.");
    } finally {
      setSending(false);
    }
  }

  if (!data || (!data.canReport && data.problems.length === 0)) return null;

  return (
    <section aria-labelledby="order-problem-heading" className="mt-6 rounded-lg border border-border bg-white p-5 shadow-sm sm:p-7">
      <h2 className="text-lg font-semibold text-foreground" id="order-problem-heading">
        Something wrong with your order?
      </h2>

      {data.problems.map((problem) => (
        <div className="mt-4 rounded-md border border-border p-3 text-sm" key={problem.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted">
              Reported {new Date(problem.reportedAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
            </span>
            <Badge tone={problem.status === "open" ? "warning" : "success"}>
              {problem.status === "open" ? "Our team is looking into it" : "Answered"}
            </Badge>
          </div>
          <p className="mt-2 text-foreground">{problem.message}</p>
          {problem.resolution && (
            <p className="mt-2 rounded bg-surface-subtle p-2 text-foreground">
              <span className="font-semibold">Our reply: </span>
              {problem.resolution}
            </p>
          )}
        </div>
      ))}

      {sent && (
        <p className="mt-3 text-sm text-foreground" role="status">
          Thank you. Our team has your report and will get back to you by email.
        </p>
      )}

      {data.canReport && !open && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={() => setOpen(true)} variant="outline">Report a problem</Button>
          {data.reportUntil && (
            <span className="text-xs text-muted">
              You can report a problem until{" "}
              {new Date(data.reportUntil).toLocaleDateString("en-NG", { dateStyle: "medium" })}.
            </span>
          )}
        </div>
      )}

      {open && (
        <div className="mt-4 grid gap-3">
          <label className="text-sm font-medium text-foreground" htmlFor="problem-message">
            What&apos;s wrong?
          </label>
          <textarea
            className="min-h-28 rounded-md border border-border px-3 py-2 text-sm"
            id="problem-message"
            maxLength={2000}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="e.g. The bag arrived with a broken strap."
            value={message}
          />
          <p className="text-xs text-muted">Tell us what happened. Our team reads every report and replies by email.</p>
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button disabled={sending || message.trim().length < 10} onClick={() => void submit()}>
              {sending ? "Sending..." : "Send report"}
            </Button>
            <Button onClick={() => setOpen(false)} variant="outline">Cancel</Button>
          </div>
        </div>
      )}
    </section>
  );
}
