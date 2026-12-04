"use client";

import { ReceiptViewer } from "@/components/shared/ReceiptViewer";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { TRANSFER_STATUS } from "@/components/admin/payments/BankTransfersPage";
import { useAuth } from "@/context/auth-context";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import { useStepUp } from "@/components/admin/security/StepUpProvider";
import {
  approveBankTransfer,
  fetchBankTransfer,
  rejectBankTransfer,
  staffReceiptLink,
  type StaffBankTransfer,
} from "@/services/bankTransferApi";

import { useNoticeToast } from "@/components/ui/Toast";
/** One transfer: receipts, and approve (with the bank reference) or reject. */
export function BankTransferDetailPage({ transferId }: { transferId: string }) {
  const { account } = useAuth();
  const stepUp = useStepUp();
  const [transfer, setTransfer] = useState<StaffBankTransfer | null>(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [viewing, setViewing] = useState<{ url: string; title: string } | null>(null);
  const [notice, setNotice] = useNoticeToast();
  const [bankReference, setBankReference] = useState("");
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setTransfer(await fetchBankTransfer(transferId));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load this transfer.");
    }
  }, [transferId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openReceipt(receiptId: string) {
    try {
      const index = transfer?.receipts.findIndex((receipt) => receipt.id === receiptId) ?? 0;
      setViewing({ url: await staffReceiptLink(transferId, receiptId), title: `Receipt ${index + 1}` });
    } catch (openError) {
      setActionError(openError instanceof Error ? openError.message : "The receipt couldn't be opened.");
    }
  }

  async function approve() {
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      const result = await stepUp(() => approveBankTransfer(transferId, bankReference.trim()));
      setNotice(
        result === "approved"
          ? "Approved. The order is now paid and can be accepted."
          : "First approval saved. Another staff member now needs to approve it too.",
      );
      await load();
    } catch (approveError) {
      setActionError(approveError instanceof Error ? approveError.message : "Could not approve the transfer.");
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await stepUp(() => rejectBankTransfer(transferId, reason.trim()));
      setNotice("Rejected. The order was cancelled and the customer was emailed.");
      setRejecting(false);
      await load();
    } catch (rejectError) {
      setActionError(rejectError instanceof Error ? rejectError.message : "Could not reject the transfer.");
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
        <PageHeading eyebrow="Bank transfers" title="Transfer" />
        <EmptyState
          action={<ButtonLink href="/admin/payments/bank-transfers" variant="outline">Back to transfers</ButtonLink>}
          description={error}
          title="Transfer unavailable"
        />
      </div>
    );
  }
  if (!transfer) return <p className="py-12 text-center text-sm text-muted" role="status">Loading transfer...</p>;

  const status = TRANSFER_STATUS[transfer.status];
  const open = transfer.status === "submitted" || transfer.status === "awaiting_second_approval";
  const gaveFirstApproval = transfer.status === "awaiting_second_approval" && transfer.firstApprovedById === account?.id;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Bank transfers"
        title={`Order ${transfer.orderNumber}`}
        description={`${transfer.customerName} · ${transfer.customerEmail}`}
        action={<ButtonLink href="/admin/payments/bank-transfers" variant="outline">Back to transfers</ButtonLink>}
      />

      {notice && <p className="rounded-md border border-success/30 bg-success/5 p-3 text-sm text-foreground" role="status">{notice}</p>}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-2xl font-semibold tabular-nums text-foreground">{formatNaira(transfer.amountKobo / 100)}</p>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Sent by</dt>
            <dd className="font-medium text-foreground">{transfer.customerName} (or the name on the receipt)</dd>
          </div>
          <div>
            <dt className="text-muted">Receipt submitted</dt>
            <dd className="font-medium text-foreground">{transfer.submittedAt ? formatDateTime(transfer.submittedAt) : "Not yet"}</dd>
          </div>
          {transfer.customerNote && (
            <div className="sm:col-span-2">
              <dt className="text-muted">Customer note</dt>
              <dd className="font-medium text-foreground">{transfer.customerNote}</dd>
            </div>
          )}
          {transfer.firstApprovedByName && (
            <div className="sm:col-span-2">
              <dt className="text-muted">First approval</dt>
              <dd className="font-medium text-foreground">
                {transfer.firstApprovedByName}
                {transfer.firstApprovedAt ? ` · ${formatDateTime(transfer.firstApprovedAt)}` : ""}
              </dd>
            </div>
          )}
          {transfer.rejectionReason && (
            <div className="sm:col-span-2">
              <dt className="text-muted">Rejection reason</dt>
              <dd className="font-medium text-danger">{transfer.rejectionReason}</dd>
            </div>
          )}
        </dl>
        <div className="mt-5">
          <h2 className="text-sm font-semibold text-foreground">Receipts</h2>
          {transfer.receipts.length === 0 ? (
            <p className="mt-1 text-sm text-muted">The customer hasn&apos;t uploaded a receipt yet.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {transfer.receipts.map((receipt, index) => (
                <Button key={receipt.id} onClick={() => void openReceipt(receipt.id)} variant="outline">
                  Open receipt {index + 1}
                </Button>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-muted">Receipts open through a private link that expires after 5 minutes.</p>
          <ReceiptViewer onClose={() => setViewing(null)} title={viewing?.title ?? "Receipt"} url={viewing?.url ?? null} />
        </div>
      </Card>

      {open && (
        <Card>
          <h2 className="text-lg font-semibold text-foreground">Decision</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Find the credit for {formatNaira(transfer.amountKobo / 100)} on ABV&apos;s bank statement before approving.
            {transfer.needsTwoApprovals &&
              " This amount needs two approvals from different staff members."}
          </p>

          {gaveFirstApproval ? (
            <p className="mt-4 rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-sm text-foreground">
              You approved it. Another staff member needs to approve it too.
            </p>
          ) : (
            <div className="mt-4 grid max-w-md gap-3">
              <Input
                id="bank-reference"
                label="Bank statement reference"
                maxLength={100}
                onChange={(event) => setBankReference(event.target.value)}
                placeholder="e.g. the session ID or narration on the statement"
                value={bankReference}
              />
              <Button disabled={busy || bankReference.trim().length < 2} onClick={() => void approve()}>
                {busy
                  ? "Saving..."
                  : transfer.status === "awaiting_second_approval"
                    ? "Give second approval"
                    : transfer.needsTwoApprovals
                      ? "Give first approval"
                      : "Approve: money received"}
              </Button>
            </div>
          )}

          <div className="mt-6 border-t border-border pt-5">
            {rejecting ? (
              <div className="grid max-w-md gap-3">
                <Textarea
                  id="reject-reason"
                  label="Reason (the customer will see this)"
                  maxLength={500}
                  onChange={(event) => setReason(event.target.value)}
                  value={reason}
                />
                <div className="flex flex-wrap gap-3">
                  <Button disabled={busy || reason.trim().length < 5} onClick={() => void reject()} variant="outline">
                    Reject and cancel the order
                  </Button>
                  <Button onClick={() => setRejecting(false)} variant="outline">Keep checking</Button>
                </div>
              </div>
            ) : (
              <button
                className="text-sm font-semibold text-danger underline underline-offset-4"
                onClick={() => setRejecting(true)}
                type="button"
              >
                The money isn&apos;t on the statement: reject
              </button>
            )}
          </div>

          {actionError && (
            <p className="mt-4 text-sm text-danger" role="alert">
              {actionError}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
