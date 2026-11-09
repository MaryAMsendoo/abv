"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable, TableRowLink } from "@/components/admin/ui/DataTable";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import { fetchRefunds, REFUND_STATUS, type Refund, type RefundStatus } from "@/services/refundsApi";

const FILTERS: Array<{ value: "" | RefundStatus; label: string }> = [
  { value: "", label: "All" },
  { value: "pending_approval", label: "Waiting for approval (older)" },
  { value: "needs_attention", label: "Needs attention" },
  { value: "awaiting_bank_payment", label: "To pay from the bank" },
  { value: "processing", label: "With Paystack" },
  { value: "paid", label: "Refunded" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

/** Every refund, with the ones needing a person listed first. Actions live on the order page. */
export function RefundsPage() {
  const [status, setStatus] = useState<"" | RefundStatus>("");
  const [rows, setRows] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchRefunds(status || undefined)
      .then((result) => {
        if (active) setRows(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load refunds.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, retry]);

  const needsPerson = rows.filter((row) =>
    ["pending_approval", "needs_attention", "awaiting_bank_payment"].includes(row.status),
  ).length;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Payments"
        title="Refunds"
        description="Every refund, with bank refunds to pay and anything Paystack couldn't finish listed first. Refunds are started by the Super Admin from the order page."
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-full max-w-xs">
          <Select
            id="refund-status"
            label="Show"
            onChange={(event) => setStatus(event.target.value as "" | RefundStatus)}
            value={status}
          >
            {FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </Select>
        </div>
        {!loading && !error && (
          <p className="text-sm text-muted" role="status">
            {needsPerson > 0 ? `${needsPerson} need someone` : "Nothing needs anyone right now"}
          </p>
        )}
      </div>

      {error ? (
        <EmptyState
          action={<Button onClick={() => setRetry((value) => value + 1)} variant="outline">Try again</Button>}
          description={error}
          title="Refunds unavailable"
        />
      ) : loading ? (
        <p className="text-sm text-muted" role="status">Loading refunds...</p>
      ) : (
        <DataTable
          caption="Refunds"
          columns={[
            {
              id: "order",
              header: "Order",
              render: (row) => <TableRowLink href={`/admin/orders/${row.orderId}`}>{row.orderNumber}</TableRowLink>,
            },
            {
              id: "amount",
              header: "Amount",
              cellClass: "tabular-nums",
              render: (row) => formatNaira(row.amountKobo / 100),
            },
            {
              id: "status",
              header: "Status",
              render: (row) => <Badge tone={REFUND_STATUS[row.status].tone}>{REFUND_STATUS[row.status].label}</Badge>,
            },
            {
              id: "reason",
              header: "Reason",
              hideBelow: "md",
              render: (row) => <span className="line-clamp-2">{row.reason}</span>,
            },
            {
              id: "who",
              header: "Started",
              hideBelow: "lg",
              render: (row) => (
                <span>
                  {row.kind === "automatic" ? "Automatic" : row.createdByName ?? "Staff"}
                  <span className="block text-xs text-muted">{formatDateTime(row.createdAt)}</span>
                </span>
              ),
            },
          ]}
          emptyState={<EmptyState description="Refunds appear here once one is started." title="No refunds" />}
          rowKey={(row) => row.id}
          rows={rows}
        />
      )}
    </div>
  );
}
