"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { formatDateTime } from "@/data/admin/format";
import { fetchOrderProblemsQueue, resolveOrderProblem, type OrderProblem } from "@/services/orderProblemsApi";

/** Problems customers reported after delivery: reply to resolve each one. */
export function OrderProblemsPage() {
  const { account } = useAuth();
  const canResolve = account?.permissions.includes("orders.decide") ?? false;
  const [filter, setFilter] = useState<"open" | "resolved" | "">("open");
  const [rows, setRows] = useState<OrderProblem[] | null>(null);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setRows(await fetchOrderProblemsQueue(filter || undefined));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load problem reports.");
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function resolve(problem: OrderProblem) {
    setBusy(problem.id);
    setError("");
    try {
      await resolveOrderProblem(problem.id, (drafts[problem.id] ?? "").trim());
      setDrafts((current) => ({ ...current, [problem.id]: "" }));
      await load();
    } catch (resolveError) {
      setError(resolveError instanceof Error ? resolveError.message : "Could not resolve the problem.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Orders"
        title="Order problems"
        description="Problems customers reported after delivery. Your reply is emailed to the customer. If they should get money back, the Super Admin refunds it from the order page."
      />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
        {([["open", "Open"], ["resolved", "Resolved"], ["", "All"]] as const).map(([value, label]) => (
          <Button
            aria-pressed={filter === value}
            key={label}
            onClick={() => setFilter(value)}
            variant={filter === value ? "primary" : "outline"}
          >
            {label}
          </Button>
        ))}
      </div>

      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      {!rows && !error && <p className="text-sm text-muted" role="status">Loading reports...</p>}
      {rows && rows.length === 0 && (
        <EmptyState
          description={filter === "open" ? "No open problem reports. Nice." : "No reports to show."}
          title="Nothing here"
        />
      )}

      {rows?.map((problem) => (
        <Card key={problem.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
              href={`/admin/orders/${problem.orderId}`}
            >
              Order {problem.orderNumber}
            </Link>
            <Badge tone={problem.status === "open" ? "warning" : "success"}>
              {problem.status === "open" ? "Open" : "Resolved"}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted">
            {problem.customerName} · {problem.customerEmail} · reported {formatDateTime(problem.reportedAt)}
          </p>
          <p className="mt-3 whitespace-pre-line text-sm text-foreground">{problem.message}</p>

          {problem.status === "resolved" ? (
            <p className="mt-3 rounded-md bg-surface-subtle p-3 text-sm text-foreground">
              <span className="font-semibold">Reply{problem.resolvedByName ? ` from ${problem.resolvedByName}` : ""}: </span>
              {problem.resolution}
            </p>
          ) : canResolve ? (
            <div className="mt-4 grid gap-2">
              <label className="text-sm font-medium text-foreground" htmlFor={`reply-${problem.id}`}>
                Reply to the customer
              </label>
              <textarea
                className="min-h-24 rounded-md border border-border px-3 py-2 text-sm"
                id={`reply-${problem.id}`}
                maxLength={1000}
                onChange={(event) => setDrafts((current) => ({ ...current, [problem.id]: event.target.value }))}
                placeholder="e.g. We're sending a replacement strap; it will arrive within 3 days."
                value={drafts[problem.id] ?? ""}
              />
              <div>
                <Button
                  disabled={busy === problem.id || (drafts[problem.id] ?? "").trim().length < 5}
                  onClick={() => void resolve(problem)}
                >
                  {busy === problem.id ? "Sending..." : "Send reply and resolve"}
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-muted">Staff who can decide orders can reply and resolve this.</p>
          )}
        </Card>
      ))}
    </div>
  );
}
