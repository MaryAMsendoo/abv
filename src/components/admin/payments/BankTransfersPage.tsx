"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable, TableRowLink } from "@/components/admin/ui/DataTable";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import {
  fetchBankTransfers,
  type BankTransferStatus,
  type StaffBankTransferRow,
} from "@/services/bankTransferApi";

export const TRANSFER_STATUS: Record<BankTransferStatus, { label: string; tone: "warning" | "success" | "danger" | "neutral" | "brand" }> = {
  awaiting_receipt: { label: "Waiting for receipt", tone: "neutral" },
  submitted: { label: "To check", tone: "warning" },
  awaiting_second_approval: { label: "Needs second approval", tone: "brand" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  expired: { label: "Expired", tone: "neutral" },
};

const FILTERS: Array<{ value: "" | BankTransferStatus; label: string }> = [
  { value: "", label: "All" },
  { value: "submitted", label: "To check" },
  { value: "awaiting_second_approval", label: "Needs second approval" },
  { value: "awaiting_receipt", label: "Waiting for receipt" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "expired", label: "Expired" },
];

/** The queue of direct bank transfers for staff to check. */
export function BankTransfersPage() {
  const [status, setStatus] = useState<"" | BankTransferStatus>("");
  const [rows, setRows] = useState<StaffBankTransferRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchBankTransfers(status || undefined)
      .then((result) => {
        if (active) setRows(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load transfers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, retry]);

  const waiting = rows.filter((row) => row.status === "submitted" || row.status === "awaiting_second_approval").length;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Payments"
        title="Bank transfers"
        description="Check each transfer against ABV's bank statement before approving it. Approved orders can then be accepted and prepared."
        action={<ButtonLink href="/admin/payments" variant="outline">All payments</ButtonLink>}
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-full max-w-xs">
          <Select
            id="transfer-status"
            label="Show"
            onChange={(event) => setStatus(event.target.value as "" | BankTransferStatus)}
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
            {waiting > 0 ? `${waiting} waiting for a decision` : "Nothing waiting for a decision"}
          </p>
        )}
      </div>

      {error ? (
        <EmptyState
          action={<Button onClick={() => setRetry((value) => value + 1)} variant="outline">Try again</Button>}
          description={error}
          title="Transfers unavailable"
        />
      ) : loading ? (
        <p className="text-sm text-muted" role="status">Loading transfers...</p>
      ) : (
        <DataTable
          caption="Bank transfers"
          columns={[
            {
              id: "order",
              header: "Order",
              render: (row) => (
                <TableRowLink href={`/admin/payments/bank-transfers/${row.id}`}>{row.orderNumber}</TableRowLink>
              ),
            },
            {
              id: "customer",
              header: "Customer",
              render: (row) => (
                <span>
                  {row.customerName}
                  <span className="block text-xs text-muted">{row.customerEmail}</span>
                </span>
              ),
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
              render: (row) => (
                <span className="grid gap-1">
                  <Badge tone={TRANSFER_STATUS[row.status].tone}>{TRANSFER_STATUS[row.status].label}</Badge>
                  {row.firstApprovedByName && row.status === "awaiting_second_approval" && (
                    <span className="text-xs text-muted">First: {row.firstApprovedByName}</span>
                  )}
                </span>
              ),
            },
            {
              id: "receipts",
              header: "Receipts",
              hideBelow: "md",
              render: (row) => row.receiptCount,
            },
            {
              id: "when",
              header: "Submitted",
              hideBelow: "md",
              render: (row) => (row.submittedAt ? formatDateTime(row.submittedAt) : "Not yet"),
            },
          ]}
          emptyState={
            <EmptyState
              description="Transfers appear here when customers choose bank transfer at checkout."
              title="No transfers"
            />
          }
          rowKey={(row) => row.id}
          rows={rows}
        />
      )}
    </div>
  );
}
