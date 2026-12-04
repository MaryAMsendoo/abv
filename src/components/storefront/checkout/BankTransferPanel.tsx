"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatNaira } from "@/lib/currency";
import { prepareReceiptImage } from "@/lib/receipt-image";
import { ReceiptViewer } from "@/components/shared/ReceiptViewer";
import {
  customerReceiptLink,
  fetchCustomerBankTransfer,
  uploadTransferReceipt,
  type CustomerBankTransfer,
} from "@/services/bankTransferApi";


function formatDeadline(iso: string) {
  return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
}

const STATUS: Record<CustomerBankTransfer["status"], { label: string; tone: "warning" | "success" | "danger" | "neutral" }> = {
  awaiting_receipt: { label: "Waiting for your transfer", tone: "warning" },
  submitted: { label: "Paid, being confirmed", tone: "warning" },
  awaiting_second_approval: { label: "Paid, being confirmed", tone: "warning" },
  approved: { label: "Payment confirmed", tone: "success" },
  rejected: { label: "Payment not confirmed", tone: "danger" },
  expired: { label: "Time to pay ended", tone: "neutral" },
};

/** Bank details, deadline and receipt upload for a bank-transfer order. */
export function BankTransferPanel({ orderId, onChanged }: { orderId: string; onChanged?: () => void }) {
  const [transfer, setTransfer] = useState<CustomerBankTransfer | null>(null);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setTransfer(await fetchCustomerBankTransfer(orderId));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "We couldn't load the payment details.");
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      // Clipboard can be blocked; the value is visible to copy by hand.
    }
  }

  async function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      // Any phone photo works: unusual formats and big photos become a JPEG here.
      const ready = await prepareReceiptImage(file);
      await uploadTransferReceipt(orderId, ready, note);
      setNote("");
      await load();
      onChanged?.();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The receipt couldn't be uploaded. Try again.");
    } finally {
      setUploading(false);
    }
  }

  async function openReceipt(receiptId: string) {
    try {
      setViewing(await customerReceiptLink(orderId, receiptId));
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "The receipt couldn't be opened.");
    }
  }

  if (!transfer) {
    return error ? (
      <p className="mt-6 text-sm text-danger" role="alert">{error}</p>
    ) : (
      <p className="mt-6 text-sm text-muted" role="status">Loading payment details...</p>
    );
  }

  const status = STATUS[transfer.status];
  // Bank details only while a receipt is still to come (orders placed before receipts went with the order).
  const showInstructions = transfer.status === "awaiting_receipt";

  return (
    <section
      aria-labelledby="bank-transfer-heading"
      className="mt-6 rounded-lg border border-brand-copper/40 bg-white p-5 shadow-sm sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground" id="bank-transfer-heading">
          Pay by bank transfer
        </h2>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      {showInstructions && transfer.bank && (
        <>
          <p className="mt-2 text-sm leading-6 text-muted">
            Transfer <strong className="text-foreground">exactly {formatNaira(transfer.amountKobo / 100)}</strong> and use{" "}
            <strong className="text-foreground">{transfer.orderNumber}</strong> as the description.
            {transfer.payBy && (
              <> Then upload the receipt by <strong className="text-foreground">{formatDeadline(transfer.payBy)}</strong>.</>
            )}
          </p>
          <dl className="mt-4 grid gap-3 rounded-md border border-border bg-surface-subtle p-4 text-sm sm:grid-cols-3">
            {[
              ["Bank", transfer.bank.bankName],
              ["Account name", transfer.bank.accountName],
              ["Account number", transfer.bank.accountNumber],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium text-muted">{label}</dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-foreground">
                  <span className="tabular-nums">{value}</span>
                  {label !== "Bank" && (
                    <button
                      className="text-xs font-semibold text-brand-copper underline underline-offset-2"
                      onClick={() => void copy(label!, value!)}
                      type="button"
                    >
                      {copied === label ? "Copied" : "Copy"}
                    </button>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {transfer.status === "submitted" && (
        <p className="mt-4 text-sm leading-6 text-muted">
          Thanks, your receipt is with us. We&apos;re checking that the money has arrived on our account, usually
          within a few working hours, and we&apos;ll email you once your order is accepted.
        </p>
      )}
      {transfer.status === "awaiting_second_approval" && (
        <p className="mt-4 text-sm leading-6 text-muted">Your transfer is being checked. We&apos;ll email you once it&apos;s confirmed.</p>
      )}
      {transfer.status === "approved" && (
        <p className="mt-4 text-sm leading-6 text-muted">Your payment is confirmed. We&apos;re preparing your order.</p>
      )}
      {transfer.status === "rejected" && (
        <p className="mt-4 text-sm leading-6 text-danger">
          We couldn&apos;t confirm this transfer, so the order was cancelled. Reason: {transfer.rejectionReason}. If you
          did send the money, contact us with your receipt.
        </p>
      )}
      {transfer.status === "expired" && (
        <p className="mt-4 text-sm leading-6 text-muted">
          We didn't get a receipt in time, so the order was cancelled. If you did send the money, contact us with your receipt.
        </p>
      )}

      {transfer.receipts.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-medium text-foreground">Your receipts</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {transfer.receipts.map((receipt, index) => (
              <li key={receipt.id}>
                <button
                  className="rounded-md border border-border px-3 py-1.5 text-sm text-foreground hover:border-brand-copper"
                  onClick={() => void openReceipt(receipt.id)}
                  type="button"
                >
                  {transfer.receipts.length > 1 ? `Receipt ${index + 1}` : "View your receipt"} · {new Date(receipt.uploadedAt).toLocaleDateString("en-NG")}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {transfer.canUpload && transfer.receipts.length < transfer.maxReceipts && (
        <div className="mt-5 grid gap-3 border-t border-border pt-5">
          <label className="text-sm font-medium text-foreground" htmlFor="transfer-note">
            Note for our team (optional)
          </label>
          <input
            className="rounded-md border border-border px-3 py-2 text-sm"
            id="transfer-note"
            maxLength={500}
            onChange={(event) => setNote(event.target.value)}
            placeholder="e.g. Sent from my wife's account, name Grace Obi"
            value={note}
          />
          <input
            accept="image/*"
            className="hidden"
            id="transfer-receipt"
            onChange={(event) => void onPick(event)}
            ref={fileInput}
            type="file"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={uploading} onClick={() => fileInput.current?.click()}>
              {uploading ? "Uploading..." : "Upload receipt"}
            </Button>
            <span className="text-xs text-muted">
              A screenshot or photo from your bank app is fine. You only need to upload it once.
            </span>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <ReceiptViewer onClose={() => setViewing(null)} title="Your receipt" url={viewing} />
    </section>
  );
}
