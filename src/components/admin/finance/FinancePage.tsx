"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import {
  fetchFinanceSummary,
  fetchReconciliationRuns,
  runReconciliationNow,
  type FinanceSummary,
  type ReconciliationRun,
} from "@/services/financeApi";

/** A Lagos calendar day (YYYY-MM-DD), shifted by `offset` days. */
function lagosDay(offset = 0) {
  return new Date(Date.now() + 3_600_000 + offset * 86_400_000).toISOString().slice(0, 10);
}

const RANGES = [
  { id: "today", label: "Today", from: () => lagosDay(0), to: () => lagosDay(0) },
  { id: "7d", label: "Last 7 days", from: () => lagosDay(-6), to: () => lagosDay(0) },
  { id: "30d", label: "Last 30 days", from: () => lagosDay(-29), to: () => lagosDay(0) },
  {
    id: "month",
    label: "This month",
    from: () => `${lagosDay(0).slice(0, 8)}01`,
    to: () => lagosDay(0),
  },
] as const;

const naira = (kobo: number) => formatNaira(kobo / 100);

const PROBLEM: Record<ReconciliationRun["differences"][number]["problem"], string> = {
  unknown_at_store: "Paid at Paystack, but no matching payment in the store",
  missing_at_paystack: "Recorded as paid here, but not in Paystack's list",
  amount_differs: "Amounts don't match",
};

export function FinancePage() {
  const [rangeId, setRangeId] = useState<(typeof RANGES)[number]["id"]>("30d");
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [runs, setRuns] = useState<ReconciliationRun[]>([]);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");
  const [openRun, setOpenRun] = useState<string | null>(null);

  const load = useCallback(async () => {
    const range = RANGES.find((item) => item.id === rangeId)!;
    setError("");
    try {
      const [nextSummary, nextRuns] = await Promise.all([
        fetchFinanceSummary(range.from(), range.to()),
        fetchReconciliationRuns(),
      ]);
      setSummary(nextSummary);
      setRuns(nextRuns);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load finance figures.");
    }
  }, [rangeId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function checkYesterday() {
    setChecking(true);
    setCheckMessage("");
    try {
      const result = await runReconciliationNow(lagosDay(-1));
      setCheckMessage(
        result.status === "matched"
          ? "Yesterday matches Paystack."
          : result.status === "failed"
            ? "The check couldn't reach Paystack. It will try again automatically."
            : "Differences found. See the list below.",
      );
      await load();
    } catch (checkError) {
      setCheckMessage(checkError instanceof Error ? checkError.message : "The check didn't run.");
    } finally {
      setChecking(false);
    }
  }

  const activeDays = summary?.daily.filter((day) => day.receivedKobo > 0 || day.refundedKobo > 0) ?? [];
  const peak = Math.max(1, ...activeDays.map((day) => day.receivedKobo));

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Insights"
        title="Finance"
        description="Money received, refunds and Paystack fees, by Lagos day. Each night yesterday's payments are checked against Paystack's records."
      />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Date range">
        {RANGES.map((range) => (
          <Button
            aria-pressed={rangeId === range.id}
            key={range.id}
            onClick={() => setRangeId(range.id)}
            variant={rangeId === range.id ? "primary" : "outline"}
          >
            {range.label}
          </Button>
        ))}
      </div>

      {error && (
        <EmptyState
          action={<Button onClick={() => void load()} variant="outline">Try again</Button>}
          description={error}
          title="Finance unavailable"
        />
      )}

      {!summary && !error && <p className="text-sm text-muted" role="status">Loading finance figures...</p>}

      {summary && (
        <>
          <StatGrid>
            <StatCard
              hint={`${summary.paystack.count} Paystack · ${summary.bankTransfer.count} bank transfer`}
              label="Money received"
              value={naira(summary.receivedKobo)}
            />
            <StatCard
              hint={summary.paystack.paymentsWithoutFee ? `${summary.paystack.paymentsWithoutFee} older payments have no fee recorded` : "Kept by Paystack on card and online payments"}
              label="Paystack fees"
              value={naira(summary.paystack.feesKobo)}
            />
            <StatCard
              hint={`Fees lost on refunded payments: ${naira(summary.feesLostOnRefundsKobo)}`}
              label="Refunded"
              value={naira(summary.refundedKobo)}
            />
            <StatCard hint="Received minus fees and refunds" label="Net" value={naira(summary.netKobo)} />
          </StatGrid>

          {(summary.open.transfersToCheck > 0 || summary.open.refunds > 0) && (
            <Card>
              <h2 className="text-base font-semibold text-foreground">Waiting on the team</h2>
              <ul className="mt-3 grid gap-2 text-sm">
                {summary.open.transfersToCheck > 0 && (
                  <li className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {summary.open.transfersToCheck} bank transfer{summary.open.transfersToCheck === 1 ? "" : "s"} to check (
                      {naira(summary.open.transfersToCheckAmountKobo)})
                    </span>
                    <ButtonLink href="/admin/payments/bank-transfers" variant="outline">Open</ButtonLink>
                  </li>
                )}
                {summary.open.refunds > 0 && (
                  <li className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {summary.open.refunds} refund{summary.open.refunds === 1 ? "" : "s"} still in progress ({naira(summary.open.refundsAmountKobo)})
                      {summary.open.refundsNeedingAttention > 0 && (
                        <Badge className="ml-2" tone="danger">{summary.open.refundsNeedingAttention} need attention</Badge>
                      )}
                    </span>
                    <ButtonLink href="/admin/payments/refunds" variant="outline">Open</ButtonLink>
                  </li>
                )}
              </ul>
            </Card>
          )}

          <section>
            <h2 className="mb-3 text-lg font-semibold text-foreground">By day</h2>
            <DataTable
              caption="Money received and refunded per day"
              columns={[
                { id: "day", header: "Day", render: (row) => new Date(`${row.day}T12:00:00Z`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" }) },
                {
                  id: "received",
                  header: "Received",
                  cellClass: "tabular-nums",
                  render: (row) => (
                    <span className="flex items-center gap-3">
                      <span className="w-28 shrink-0">{naira(row.receivedKobo)}</span>
                      <span aria-hidden="true" className="hidden h-2 flex-1 rounded-full bg-surface sm:block">
                        <span
                          className="block h-2 rounded-full bg-brand-copper"
                          style={{ width: `${Math.round((row.receivedKobo / peak) * 100)}%` }}
                        />
                      </span>
                    </span>
                  ),
                },
                { id: "refunded", header: "Refunded", cellClass: "tabular-nums", render: (row) => (row.refundedKobo ? naira(row.refundedKobo) : "—") },
              ]}
              emptyState={<EmptyState description="No payments or refunds in this period." title="Nothing yet" />}
              rowKey={(row) => row.day}
              rows={[...activeDays].reverse()}
            />
          </section>
        </>
      )}

      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Daily check with Paystack</h2>
            <p className="text-sm text-muted">
              Runs automatically for yesterday. Payments Paystack has but the store missed are confirmed on the spot.
            </p>
          </div>
          <Button disabled={checking} onClick={() => void checkYesterday()} variant="outline">
            {checking ? "Checking..." : "Check yesterday now"}
          </Button>
        </div>
        {checkMessage && <p className="text-sm text-foreground" role="status">{checkMessage}</p>}
        {runs.length === 0 ? (
          <p className="text-sm text-muted">No checks yet. The first runs tonight.</p>
        ) : (
          <ul className="grid gap-2">
            {runs.map((run) => (
              <li className="rounded-md border border-border bg-white p-3" key={run.id}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-foreground">
                    {new Date(`${run.day}T12:00:00Z`).toLocaleDateString("en-NG", { dateStyle: "medium" })}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="text-muted tabular-nums">
                      Paystack {run.paystackCount} · store {run.recordedCount}
                      {run.fixedCount ? ` · ${run.fixedCount} fixed` : ""}
                    </span>
                    <Badge tone={run.status === "matched" ? "success" : run.status === "failed" ? "neutral" : "danger"}>
                      {run.status === "matched" ? "Matches" : run.status === "failed" ? "Couldn't run" : `${run.differences.length} to check`}
                    </Badge>
                  </span>
                </div>
                {run.status === "differences" && (
                  <>
                    <button
                      aria-expanded={openRun === run.id}
                      className="mt-2 text-xs font-semibold text-brand-copper underline underline-offset-2"
                      onClick={() => setOpenRun((current) => (current === run.id ? null : run.id))}
                      type="button"
                    >
                      {openRun === run.id ? "Hide details" : "Show details"}
                    </button>
                    {openRun === run.id && (
                      <ul className="mt-2 grid gap-1 text-xs">
                        {run.differences.map((difference) => (
                          <li className="rounded bg-surface-subtle px-2 py-1" key={`${difference.reference}-${difference.problem}`}>
                            <span className="font-mono">{difference.reference}</span>: {PROBLEM[difference.problem]}
                            {difference.paystackAmountKobo !== undefined && ` · Paystack ${naira(difference.paystackAmountKobo)}`}
                            {difference.recordedAmountKobo !== undefined && ` · store ${naira(difference.recordedAmountKobo)}`}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
                {run.status === "failed" && run.error && <p className="mt-1 text-xs text-muted">{run.error}</p>}
                <p className="mt-1 text-xs text-muted">Checked {formatDateTime(run.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
