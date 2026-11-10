"use client";

import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { useAuth } from "@/context/auth-context";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import { useStepUp } from "@/components/admin/security/StepUpProvider";
import {
  approveRefund,
  cancelRefund,
  fetchOrderRefunds,
  recordBankRefundPaid,
  REFUND_STATUS,
  startRefund,
  type OrderRefundSummary,
  type Refund,
} from "@/services/refundsApi";

/** Refunds for one order: what was paid, what can still go back, and actions. */
export function OrderRefunds({ orderId, onChanged }: { orderId: string; onChanged?: () => void }) {
  const confirm = useConfirm();
  const { account } = useAuth();
  const stepUp = useStepUp();
  const permissions = account?.permissions ?? [];
  const canCreate = permissions.includes("refunds.create");
  const canApprove = permissions.includes("refunds.approve");

  const [summary, setSummary] = useState<OrderRefundSummary | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [bankReference, setBankReference] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      setSummary(await fetchOrderRefunds(orderId));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load refunds.");
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await stepUp(action);
      setNotice(success);
      await load();
      onChanged?.();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!summary) {
    return error ? <p className="text-sm text-danger" role="alert">{error}</p> : null;
  }
  // Nothing to show for orders that were never paid.
  if (summary.paidKobo === 0 && summary.refunds.length === 0) return null;

  const amountKobo = Math.round(Number(amount) * 100);
  const amountValid = Number.isFinite(amountKobo) && amountKobo > 0 && amountKobo <= summary.refundableKobo;

  function actionsFor(refund: Refund) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {/* Only refunds recorded before 9 Nov 2026 can still be waiting. */}
        {refund.status === "pending_approval" && canApprove && (
          <Button disabled={busy} onClick={() => void run(() => approveRefund(refund.id), "Refund approved and sent.")}>
            Approve and send
          </Button>
        )}
        {refund.status === "pending_approval" && (canApprove || canCreate) && (
          <Button
            disabled={busy}
            onClick={() => void run(() => cancelRefund(refund.id), "Refund cancelled.")}
            variant="outline"
          >
            Cancel
          </Button>
        )}
        {refund.status === "awaiting_bank_payment" && canApprove && (
          <>
            <input
              aria-label="Bank reference of the refund transfer"
              className="w-44 rounded-md border border-border px-2 py-1.5 text-sm"
              onChange={(event) => setBankReference((current) => ({ ...current, [refund.id]: event.target.value }))}
              placeholder="Bank reference"
              value={bankReference[refund.id] ?? ""}
            />
            <Button
              disabled={busy || (bankReference[refund.id] ?? "").trim().length < 2}
              onClick={() =>
                void run(
                  () => recordBankRefundPaid(refund.id, (bankReference[refund.id] ?? "").trim()),
                  "Bank refund recorded. The customer has been emailed.",
                )
              }
            >
              Mark as paid
            </Button>
          </>
        )}
      </div>
    );
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Refunds</h2>
        <p className="text-sm text-muted tabular-nums">
          Paid {formatNaira(summary.paidKobo / 100)} · can still refund {formatNaira(summary.refundableKobo / 100)}
        </p>
      </div>

      {summary.refunds.length > 0 && (
        <ul className="mt-4 grid gap-3">
          {summary.refunds.map((refund) => (
            <li className="grid gap-2 rounded-md border border-border p-3" key={refund.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold tabular-nums text-foreground">{formatNaira(refund.amountKobo / 100)}</span>
                <Badge tone={REFUND_STATUS[refund.status].tone}>{REFUND_STATUS[refund.status].label}</Badge>
              </div>
              <p className="text-sm text-foreground">{refund.reason}</p>
              <p className="text-xs text-muted">
                {refund.kind === "automatic" ? "Automatic" : `Started by ${refund.createdByName ?? "staff"}`}
                {refund.approvedByName ? ` · approved by ${refund.approvedByName}` : ""}
                {" · "}
                {formatDateTime(refund.createdAt)}
                {refund.method === "bank" ? " · paid back from ABV's bank" : " · through Paystack"}
                {refund.bankReference ? ` · ref ${refund.bankReference}` : ""}
              </p>
              {refund.failureReason && <p className="text-xs text-danger">{refund.failureReason}</p>}
              {refund.status === "needs_attention" && (
                <p className="text-xs text-danger">
                  Paystack couldn&apos;t finish this refund on its own. Check it in the Paystack dashboard.
                </p>
              )}
              {actionsFor(refund)}
            </li>
          ))}
        </ul>
      )}

      {canCreate && summary.refundableKobo > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          {open ? (
            <div className="grid max-w-md gap-3">
              <Input
                id="refund-amount"
                inputMode="decimal"
                label={`Amount (NGN, up to ${formatNaira(summary.refundableKobo / 100)})`}
                min="0"
                onChange={(event) => setAmount(event.target.value)}
                step="any"
                type="number"
                value={amount}
              />
              <button
                className="justify-self-start text-xs font-semibold text-brand-copper underline underline-offset-2"
                onClick={() => setAmount(String(summary.refundableKobo / 100))}
                type="button"
              >
                Refund the full remaining amount
              </button>
              <Textarea
                id="refund-reason"
                label="Reason (kept in the record; the customer sees the amount, not the reason)"
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
                value={reason}
              />
              <p className="text-xs text-muted">
                {summary.paymentMethod === "bank_transfer"
                  ? "The refund is recorded now; pay it from ABV's bank and then mark it as paid here."
                  : "The money is sent back through Paystack as soon as you confirm. This can't be undone."}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  disabled={busy || !amountValid || reason.trim().length < 3}
                  onClick={async () => {
                    const yes = await confirm({
                      title: `Refund ${formatNaira(amountKobo / 100)}?`,
                      description:
                        summary.paymentMethod === "bank_transfer"
                          ? "It's recorded now. Then pay it from ABV's bank account and mark it as paid here."
                          : "The money goes back to the customer's card through Paystack. This can't be undone.",
                      confirmLabel: "Refund now",
                    });
                    if (!yes) return;
                    void run(async () => {
                      await startRefund(orderId, amountKobo, reason.trim());
                      setOpen(false);
                      setAmount("");
                      setReason("");
                    }, summary.paymentMethod === "bank_transfer"
                      ? "Refund recorded. Pay it from ABV's bank, then mark it as paid."
                      : "Refund sent to Paystack. The customer has been emailed.");
                  }}
                >
                  Refund now
                </Button>
                <Button onClick={() => setOpen(false)} variant="outline">Cancel</Button>
              </div>
            </div>
          ) : (
            <Button onClick={() => setOpen(true)} variant="outline">Start a refund</Button>
          )}
        </div>
      )}

      {notice && <p className="mt-3 text-sm text-foreground" role="status">{notice}</p>}
      {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
    </Card>
  );
}
