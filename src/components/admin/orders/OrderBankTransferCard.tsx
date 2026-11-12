"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { TRANSFER_STATUS } from "@/components/admin/payments/BankTransfersPage";
import { useStepUp } from "@/components/admin/security/StepUpProvider";
import { useAuth } from "@/context/auth-context";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import {
  approveBankTransfer,
  fetchBankTransfer,
  rejectBankTransfer,
  staffReceiptLink,
  type StaffBankTransfer,
} from "@/services/bankTransferApi";

/**
 * On a bank-transfer order: the customer's receipt, and the decision. When
 * the money is on ABV's statement, one action confirms the payment and
 * accepts the order (large amounts need a second person first).
 */
export function OrderBankTransferCard({
  transferId,
  onPaid,
  onRejected,
}: {
  transferId: string;
  /** The payment is confirmed: the page reloads the order and accepts it. */
  onPaid: () => Promise<void>;
  onRejected: () => Promise<void>;
}) {
  const { account } = useAuth();
  const canVerify = account?.permissions.includes("payments.verify") ?? false;
  const stepUp = useStepUp();
  const [transfer, setTransfer] = useState<StaffBankTransfer | null>(null);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [bankReference, setBankReference] = useState("");
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await fetchBankTransfer(transferId);
      setTransfer(next);
      const first = next.receipts[0];
      setReceiptUrl(first ? await staffReceiptLink(transferId, first.id) : "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "The bank transfer didn't load.");
    }
  }, [transferId]);

  useEffect(() => {
    if (canVerify) void load();
  }, [canVerify, load]);

  if (!canVerify) {
    return (
      <Card>
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">Bank transfer</h2>
        <p className="mt-3 text-sm text-muted">
          Checking bank transfers needs the &quot;Check bank transfers&quot; access. Ask the Super Admin.
        </p>
      </Card>
    );
  }
  if (!transfer) {
    return (
      <Card>
        <p className={`text-sm ${error ? "text-danger" : "text-muted"}`} role={error ? "alert" : "status"}>
          {error || "Loading the bank transfer…"}
        </p>
      </Card>
    );
  }

  const status = TRANSFER_STATUS[transfer.status];
  const open = transfer.status === "submitted" || transfer.status === "awaiting_second_approval";
  const gaveFirstApproval = transfer.status === "awaiting_second_approval" && transfer.firstApprovedById === account?.id;

  async function openReceipt(receiptId: string) {
    try {
      window.open(await staffReceiptLink(transferId, receiptId), "_blank", "noopener,noreferrer");
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "The receipt couldn't be opened.");
    }
  }

  async function approve() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await stepUp(() => approveBankTransfer(transferId, bankReference.trim()));
      if (result === "approved") {
        await onPaid();
      } else {
        setMessage("Your confirmation is saved. Another staff member must also confirm this amount before the order is accepted.");
      }
      await load();
    } catch (approveError) {
      setError(approveError instanceof Error ? approveError.message : "The payment couldn't be confirmed.");
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await stepUp(() => rejectBankTransfer(transferId, reason.trim()));
      setRejecting(false);
      await onRejected();
      await load();
    } catch (rejectError) {
      setError(rejectError instanceof Error ? rejectError.message : "The transfer couldn't be rejected.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Bank transfer receipt</h2>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <div>
          {receiptUrl ? (
            <button
              aria-label="Open the receipt full size"
              className="block w-full overflow-hidden rounded-md border border-border bg-surface"
              onClick={() => transfer.receipts[0] && void openReceipt(transfer.receipts[0].id)}
              type="button"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a private, short-lived link */}
              <img alt="The customer's transfer receipt" className="max-h-80 w-full object-contain" src={receiptUrl} />
            </button>
          ) : (
            <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted">No receipt uploaded yet.</p>
          )}
          {receiptUrl && <p className="mt-1 text-xs text-muted">Click to open it full size.</p>}
        </div>

        <dl className="grid content-start gap-3 text-sm">
          <div>
            <dt className="text-muted">Look on ABV&apos;s statement for</dt>
            <dd className="mt-0.5 text-xl font-semibold tabular-nums text-foreground">{formatNaira(transfer.amountKobo / 100)}</dd>
            <dd className="text-muted">from {transfer.customerName} (or the name on the receipt)</dd>
          </div>
          <div>
            <dt className="text-muted">Receipt sent</dt>
            <dd className="font-medium text-foreground">{transfer.submittedAt ? formatDateTime(transfer.submittedAt) : "Not yet"}</dd>
          </div>
          {transfer.customerNote && (
            <div>
              <dt className="text-muted">Customer&apos;s note</dt>
              <dd className="font-medium text-foreground">{transfer.customerNote}</dd>
            </div>
          )}
          {transfer.firstApprovedByName && (
            <div>
              <dt className="text-muted">First confirmation</dt>
              <dd className="font-medium text-foreground">
                {transfer.firstApprovedByName}
                {transfer.firstApprovedAt ? ` · ${formatDateTime(transfer.firstApprovedAt)}` : ""}
              </dd>
            </div>
          )}
          {transfer.rejectionReason && (
            <div>
              <dt className="text-muted">Rejected because</dt>
              <dd className="font-medium text-danger">{transfer.rejectionReason}</dd>
            </div>
          )}
        </dl>
      </div>

      {open && (
        <div className="mt-6 border-t border-border pt-5">
          {gaveFirstApproval ? (
            <p className="rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-sm text-foreground">
              You confirmed it. Another staff member must also confirm it before the order is accepted.
            </p>
          ) : (
            <div className="grid max-w-md gap-3">
              <p className="text-sm leading-6 text-muted">
                Found the money on the statement? Enter its reference to confirm the payment and accept the order.
                {transfer.needsTwoApprovals && " This amount needs two different staff members to confirm it."}
              </p>
              <Input
                id="order-bank-reference"
                label="Bank statement reference"
                maxLength={100}
                onChange={(event) => setBankReference(event.target.value)}
                placeholder="e.g. the session ID or narration on the statement"
                value={bankReference}
              />
              <Button disabled={busy || bankReference.trim().length < 2} onClick={() => void approve()}>
                {busy
                  ? "Saving…"
                  : transfer.needsTwoApprovals && transfer.status === "submitted"
                    ? "Money received: give first confirmation"
                    : "Money received: accept order"}
              </Button>
            </div>
          )}

          <div className="mt-5">
            {rejecting ? (
              <div className="grid max-w-md gap-3">
                <Textarea
                  id="order-reject-reason"
                  label="Reason (the customer will see this)"
                  maxLength={500}
                  onChange={(event) => setReason(event.target.value)}
                  value={reason}
                />
                <div className="flex flex-wrap gap-3">
                  <Button disabled={busy || reason.trim().length < 5} onClick={() => void reject()} variant="outline">
                    Reject and cancel the order
                  </Button>
                  <Button onClick={() => setRejecting(false)} variant="outline">
                    Keep checking
                  </Button>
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
        </div>
      )}

      {message && (
        <p className="mt-4 text-sm text-foreground" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-4 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </Card>
  );
}
