"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable, type TableColumn } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import { ChannelTabs, CostNote, DateFilter, ExportButtons, rangeFor } from "@/components/admin/store/ReportBits";
import { Difference, PaymentBadges, type PaymentBadgeInput } from "@/components/admin/store/StoreBits";
import type { Channel } from "@/services/salesReportsApi";
import {
  fetchFinanceSummary,
  fetchReconciliationRuns,
  profitFigures,
  type ProfitDay,
  runReconciliationNow,
  type FinanceSummary,
  type ReconciliationRun,
} from "@/services/financeApi";

/** A Lagos calendar day (YYYY-MM-DD), shifted by `offset` days. */
function lagosDay(offset = 0) {
  return new Date(Date.now() + 3_600_000 + offset * 86_400_000).toISOString().slice(0, 10);
}

const naira = (kobo: number) => formatNaira(kobo / 100);

const PROBLEM: Record<ReconciliationRun["differences"][number]["problem"], string> = {
  unknown_at_store: "Paid at Paystack, but no matching payment in the store",
  missing_at_paystack: "Recorded as paid here, but not in Paystack's list",
  amount_differs: "Amounts don't match",
};

export function FinancePage() {
  const [range, setRange] = useState(() => rangeFor("30"));
  const [channel, setChannel] = useState<Channel>("all");
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [runs, setRuns] = useState<ReconciliationRun[]>([]);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");
  const [openRun, setOpenRun] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const [nextSummary, nextRuns] = await Promise.all([
        fetchFinanceSummary(range.from, range.to),
        fetchReconciliationRuns(),
      ]);
      setSummary(nextSummary);
      setRuns(nextRuns);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load finance figures.");
    }
  }, [range]);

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

  const showOnline = channel !== "in_store";
  const showStore = channel !== "online";
  const days = (summary?.daily ?? []).map((day) => {
    const store = summary?.inStore.daily[day.day] ?? 0;
    const online = day.receivedKobo;
    return { ...day, onlineKobo: online, storeKobo: store, receivedKobo: (showOnline ? online : 0) + (showStore ? store : 0) };
  });
  const activeDays = days.filter((day) => day.receivedKobo > 0 || (showOnline && day.refundedKobo > 0));
  const peak = Math.max(1, ...activeDays.map((day) => day.receivedKobo));

  // Money received, by how it was paid.
  type MethodRow = { key: string; badge: PaymentBadgeInput; details: string; channel: "online" | "in_store"; count: number; amountKobo: number; feesKobo: number };
  const methodRows: MethodRow[] = summary
    ? ([
        { key: "paystack", badge: { method: "paystack" }, details: "Card, bank or USSD", channel: "online", count: summary.paystack.count, amountKobo: summary.paystack.amountKobo, feesKobo: summary.paystack.feesKobo },
        { key: "bank_transfer", badge: { method: "bank_transfer" }, details: "Receipts approved by staff", channel: "online", count: summary.bankTransfer.count, amountKobo: summary.bankTransfer.amountKobo, feesKobo: 0 },
        { key: "cash", badge: { method: "cash" }, details: "Cash drawer", channel: "in_store", count: summary.inStore.cash.count, amountKobo: summary.inStore.cash.amountKobo, feesKobo: 0 },
        ...summary.inStore.terminals.map((terminal): MethodRow => ({
          key: terminal.terminalId,
          badge: { method: "pos", terminal: terminal.name },
          details: terminal.location,
          channel: "in_store",
          count: terminal.count,
          amountKobo: terminal.amountKobo,
          feesKobo: 0,
        })),
      ] satisfies MethodRow[] as MethodRow[]).filter((row) => (row.channel === "online" ? showOnline : showStore))
    : [];
  const receivedKobo = methodRows.reduce((sum, row) => sum + row.amountKobo, 0);
  const feesKobo = showOnline ? (summary?.paystack.feesKobo ?? 0) : 0;
  const profitRows = (summary?.profit ?? []).filter((row) => (row.channel === "online" ? showOnline : showStore));
  const profit = profitRows.reduce(
    (sum, row) => ({
      salesWithCost: sum.salesWithCost + row.salesWithCostKobo,
      cost: sum.cost + row.costKobo,
      discount: sum.discount + row.discountKobo,
      fees: sum.fees + row.feesKobo,
      unitsWithoutCost: sum.unitsWithoutCost + row.unitsWithoutCost,
    }),
    { salesWithCost: 0, cost: 0, discount: 0, fees: 0, unitsWithoutCost: 0 },
  );
  const profitKobo = profit.salesWithCost - profit.cost - profit.discount - profit.fees;
  const tills = summary?.inStore.tills;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={<ExportButtons path="/admin/finance/export" query={{ from: range.from, to: range.to, channel }} />}
        eyebrow="Insights"
        title="Finance"
        description="Money received online (Paystack, bank transfer) and at the shop (cash, each POS), fees, refunds and, for the Super Admin, profit after cost price."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChannelTabs onChange={setChannel} value={channel} />
        <DateFilter onChange={setRange} value={range} />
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
              hint={`Online ${naira(summary.receivedKobo)} · In-store ${naira(summary.inStore.amountKobo)}`}
              label="Money received"
              value={naira(receivedKobo)}
            />
            <StatCard
              hint={
                !showOnline
                  ? "POS charges aren't recorded here; check each terminal's statement"
                  : summary.paystack.paymentsWithoutFee
                    ? `${summary.paystack.paymentsWithoutFee} older payments have no fee recorded`
                    : "Kept by Paystack on card and online payments"
              }
              label="Paystack fees"
              value={showOnline ? naira(summary.paystack.feesKobo) : "—"}
            />
            {summary.profit ? (
              <StatCard
                hint={`Item sales with a cost price − cost − discounts${showOnline ? " − Paystack fees" : ""}${profit.unitsWithoutCost ? ` · ${profit.unitsWithoutCost} unit(s) without a cost price left out` : ""}`}
                label="Profit"
                value={naira(profitKobo)}
              />
            ) : (
              <StatCard
                hint={`Fees lost on refunded payments: ${naira(summary.feesLostOnRefundsKobo)}`}
                label="Refunded"
                value={naira(summary.refundedKobo)}
              />
            )}
            {showStore && tills ? (
              <StatCard
                hint={`${tills.closed} till(s) closed${tills.unbalanced ? `, ${tills.unbalanced} didn't balance` : ""}${tills.stillOpen ? ` · ${tills.stillOpen} still open` : ""}`}
                label="Till differences"
                value={tills.cashDifferenceKobo + tills.posDifferenceKobo === 0 ? "Balanced" : `${tills.cashDifferenceKobo + tills.posDifferenceKobo < 0 ? "Short " : "Over "}${naira(Math.abs(tills.cashDifferenceKobo + tills.posDifferenceKobo))}`}
              />
            ) : (
              <StatCard hint="Received minus fees and refunds" label="Net" value={naira(summary.netKobo)} />
            )}
          </StatGrid>
          {!summary.profit && <CostNote />}

          {summary.profitDaily && <ProfitSection channel={channel} days={summary.profitDaily} />}

          <section className="grid gap-3">
            <h2 className="text-lg font-semibold text-foreground">By payment method</h2>
            <DataTable
              caption="Money received by payment method"
              columns={[
                { id: "method", header: "Paid by", render: (row) => <PaymentBadges payments={[row.badge]} /> },
                { id: "details", header: "Details", hideBelow: "md", render: (row) => row.details },
                { id: "channel", header: "Channel", hideBelow: "sm", render: (row) => (row.channel === "online" ? "Online" : "In-store") },
                { id: "count", header: "Payments", cellClass: "tabular-nums", render: (row) => row.count },
                { id: "amount", header: "Received", cellClass: "tabular-nums font-semibold", render: (row) => naira(row.amountKobo) },
                { id: "fees", header: "Fees", hideBelow: "md", cellClass: "tabular-nums", render: (row) => (row.feesKobo ? naira(row.feesKobo) : "—") },
              ]}
              rowKey={(row) => row.key}
              rows={methodRows}
            />
            {showStore && tills && (tills.cashDifferenceKobo !== 0 || tills.posDifferenceKobo !== 0) && (
              <p className="text-sm text-muted">
                Closed tills: cash <Difference kobo={tills.cashDifferenceKobo} />, POS <Difference kobo={tills.posDifferenceKobo} />. Each till&apos;s note is on the{" "}
                <a className="font-semibold text-brand-copper" href="/admin/store/till">Till page</a>.
              </p>
            )}
          </section>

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
                ...(channel === "all"
                  ? [{ id: "split", header: "Online / in-store", hideBelow: "md" as const, cellClass: "tabular-nums", render: (row: (typeof activeDays)[number]) => `${naira(row.onlineKobo)} / ${naira(row.storeKobo)}` }]
                  : []),
                { id: "refunded", header: "Refunded", cellClass: "tabular-nums", render: (row) => (showOnline && row.refundedKobo ? naira(row.refundedKobo) : "—") },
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
              Every night we compare yesterday's payments with Paystack's records and fix any we missed.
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

/**
 * Super Admin: profit after cost price and expenses, in total and day by day.
 * Expenses are the whole shop's, so with "Online" or "In-store" chosen only
 * the profit before expenses is shown.
 */
function ProfitSection({ days, channel }: { days: ProfitDay[]; channel: Channel }) {
  const all = channel === "all";
  const rows = days.map((day) => profitFigures(day, channel));
  const total = rows.reduce(
    (sum, row) => ({
      salesKobo: sum.salesKobo + row.salesKobo,
      costKobo: sum.costKobo + row.costKobo,
      discountKobo: sum.discountKobo + row.discountKobo,
      feesKobo: sum.feesKobo + row.feesKobo,
      grossProfitKobo: sum.grossProfitKobo + row.grossProfitKobo,
      expensesKobo: sum.expensesKobo + row.expensesKobo,
      netProfitKobo: sum.netProfitKobo + row.netProfitKobo,
      unitsWithoutCost: sum.unitsWithoutCost + row.unitsWithoutCost,
    }),
    { salesKobo: 0, costKobo: 0, discountKobo: 0, feesKobo: 0, grossProfitKobo: 0, expensesKobo: 0, netProfitKobo: 0, unitsWithoutCost: 0 },
  );
  const active = rows.filter((row) => row.salesKobo || row.expensesKobo || row.feesKobo).reverse();
  const signed = (kobo: number) => <span className={kobo < 0 ? "text-danger" : undefined}>{naira(kobo)}</span>;
  type Row = (typeof rows)[number];
  const columns: (TableColumn<Row> & { total: ReactNode })[] = [
    {
      id: "day",
      header: "Day",
      render: (row) => new Date(`${row.day}T12:00:00Z`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" }),
      total: "Total",
    },
    { id: "sales", header: "Item sales", cellClass: "tabular-nums", render: (row) => naira(row.salesKobo), total: naira(total.salesKobo) },
    { id: "cost", header: "Cost price", cellClass: "tabular-nums", render: (row) => naira(row.costKobo), total: naira(total.costKobo) },
    { id: "discount", header: "Discounts", hideBelow: "lg", cellClass: "tabular-nums", render: (row) => (row.discountKobo ? naira(row.discountKobo) : "—"), total: naira(total.discountKobo) },
    ...(channel !== "in_store"
      ? [{ id: "fees", header: "Paystack fees", hideBelow: "lg" as const, cellClass: "tabular-nums", render: (row: Row) => (row.feesKobo ? naira(row.feesKobo) : "—"), total: naira(total.feesKobo) }]
      : []),
    { id: "gross", header: "Profit", cellClass: "tabular-nums font-semibold", render: (row) => signed(row.grossProfitKobo), total: signed(total.grossProfitKobo) },
    ...(all
      ? [
          { id: "expenses", header: "Expenses", cellClass: "tabular-nums", render: (row: Row) => (row.expensesKobo ? naira(row.expensesKobo) : "—"), total: naira(total.expensesKobo) },
          { id: "net", header: "Net profit", cellClass: "tabular-nums font-semibold", render: (row: Row) => signed(row.netProfitKobo), total: signed(total.netProfitKobo) },
        ]
      : []),
  ];
  const hide = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell" } as const;

  return (
    <section className="grid gap-3" id="profit">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Profit and expenses</h2>
          <p className="max-w-3xl text-sm text-muted">
            Only you see this. Profit = item sales − their cost price − discounts{channel !== "in_store" ? " − Paystack fees" : ""}. Items without a cost price are left out, with their discounts and fees.
            {all ? " Net profit is what's left after the shop's expenses." : " Expenses are the whole shop's, so choose \"All\" to see net profit."}
          </p>
        </div>
        <ButtonLink href="/admin/finance/expenses" variant="outline">Record an expense</ButtonLink>
      </div>
      <StatGrid>
        <StatCard hint="What customers paid for items" label="Item sales" value={naira(total.salesKobo)} />
        <StatCard hint="What those items cost you" label="Cost price" value={naira(total.costKobo)} />
        <StatCard
          hint={all ? `Profit ${naira(total.grossProfitKobo)} − expenses ${naira(total.expensesKobo)}` : "Before expenses"}
          label={all ? "Net profit" : "Profit"}
          value={naira(all ? total.netProfitKobo : total.grossProfitKobo)}
        />
        <StatCard hint={all ? "Rent, transport, salaries and more" : "Shown with \"All\" chosen"} label="Expenses" value={all ? naira(total.expensesKobo) : "—"} />
      </StatGrid>
      {total.unitsWithoutCost > 0 && (
        <p className="text-sm text-muted">
          {total.unitsWithoutCost} item{total.unitsWithoutCost === 1 ? "" : "s"} sold without a cost price {total.unitsWithoutCost === 1 ? "is" : "are"} left out of profit.{" "}
          <a className="font-semibold text-brand-copper" href="/admin/products/costs">Add cost prices</a>
        </p>
      )}
      <DataTable
        caption="Profit and expenses per day"
        columns={columns}
        emptyState={<EmptyState description="No sales or expenses in this period." title="Nothing yet" />}
        footer={
          <tr className="font-semibold">
            {columns.map((column) => (
              <td className={`px-4 py-3 ${column.cellClass ?? ""} ${column.hideBelow ? hide[column.hideBelow] : ""}`} key={column.id}>
                {column.total}
              </td>
            ))}
          </tr>
        }
        rowKey={(row) => row.day}
        rows={active}
      />
    </section>
  );
}
