"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { formatNaira } from "@/lib/currency";
import { prepareReceiptImage } from "@/lib/receipt-image";
import { fetchCheckoutBankDetails } from "@/services/storefrontApi";
import type { BankDetails } from "@/services/bankTransferApi";


/**
 * Checkout, paying by bank transfer: ABV's account and the exact amount,
 * then the receipt. The order is only placed with the receipt attached, and
 * staff accept it once the money is on ABV's statement.
 */
export function CheckoutBankTransfer({
  amountKobo,
  amountReady,
  receipt,
  onReceipt,
  note,
  onNote,
  disabled,
}: {
  amountKobo: number;
  /** False until the delivery fee is known, so the amount isn't final yet. */
  amountReady: boolean;
  receipt: File | null;
  onReceipt: (file: File | null) => void;
  note: string;
  onNote: (note: string) => void;
  disabled?: boolean;
}) {
  const [bank, setBank] = useState<BankDetails | null>(null);
  const [loadError, setLoadError] = useState("");
  const [fileError, setFileError] = useState("");
  const [copied, setCopied] = useState("");
  const [preview, setPreview] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetchCheckoutBankDetails()
      .then((details) => {
        if (!active) return;
        setBank(details);
        if (!details) setLoadError("Bank transfer isn't available right now.");
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : "The bank details didn't load. Refresh to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!receipt) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(receipt);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [receipt]);

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      // Clipboard can be blocked; the value is on screen to copy by hand.
    }
  }

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setFileError("");
    try {
      // Any phone photo works: unusual formats and big photos become a JPEG here.
      onReceipt(await prepareReceiptImage(file));
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "This photo can't be used. Try a screenshot of the receipt.");
    }
  }

  if (loadError) {
    return (
      <p className="mt-4 rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
        {loadError}
      </p>
    );
  }
  if (!bank) {
    return (
      <p className="mt-4 text-sm text-muted" role="status">
        Loading ABV&apos;s bank details…
      </p>
    );
  }

  return (
    <div className="mt-4 grid gap-5 rounded-lg border border-border bg-surface-subtle p-4 sm:p-5">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Step 1: Transfer the exact amount</h3>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-brand-copper">
          {amountReady ? formatNaira(amountKobo / 100) : "—"}
        </p>
        {!amountReady && (
          <p className="mt-1 text-xs text-muted">Choose your state and town above to see the amount with delivery.</p>
        )}
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          {[
            ["Bank", bank.bankName],
            ["Account name", bank.accountName],
            ["Account number", bank.accountNumber],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-medium text-muted">{label}</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2 font-semibold text-foreground">
                <span className="tabular-nums">{value}</span>
                {label === "Account number" && (
                  <button
                    className="text-xs font-semibold text-brand-copper underline underline-offset-2"
                    onClick={() => void copy(label, value!)}
                    type="button"
                  >
                    {copied === label ? "Copied" : "Copy"}
                  </button>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground">Step 2: Upload the receipt</h3>
        <p className="mt-1 text-xs leading-5 text-muted">
          A screenshot or photo of the transfer receipt from your bank app. We check it against our account and
          start preparing your order as soon as the money is confirmed.
        </p>
        <input
          accept="image/*"
          className="sr-only"
          disabled={disabled}
          id="checkout-receipt"
          onChange={(event) => void pick(event)}
          ref={fileInput}
          type="file"
        />
        {receipt ? (
          <div className="mt-3 flex items-center gap-3 rounded-md border border-success/40 bg-white p-3">
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element -- a local preview of the chosen file
              <img alt="Your receipt" className="size-16 shrink-0 rounded object-cover" src={preview} />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{receipt.name}</p>
              <p className="text-xs text-success">Receipt ready to send with your order</p>
            </div>
            <button
              className="text-sm font-semibold text-brand-copper underline underline-offset-2 disabled:opacity-50"
              disabled={disabled}
              onClick={() => fileInput.current?.click()}
              type="button"
            >
              Change
            </button>
          </div>
        ) : (
          <button
            className="mt-3 flex w-full flex-col items-center gap-1 rounded-md border-2 border-dashed border-brand-copper/50 bg-white px-4 py-6 text-center hover:border-brand-copper disabled:opacity-50"
            disabled={disabled}
            onClick={() => fileInput.current?.click()}
            type="button"
          >
            <span className="text-sm font-semibold text-brand-copper">Choose receipt image</span>
            <span className="text-xs text-muted">A screenshot or photo from your phone</span>
          </button>
        )}
        {fileError && (
          <p className="mt-2 text-sm text-danger" role="alert">
            {fileError}
          </p>
        )}
        <label className="mt-3 block text-xs font-medium text-muted" htmlFor="checkout-receipt-note">
          Note for us (optional)
        </label>
        <input
          className="mt-1 min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm focus:border-brand-copper"
          disabled={disabled}
          id="checkout-receipt-note"
          maxLength={500}
          onChange={(event) => onNote(event.target.value)}
          placeholder="e.g. paid from my sister's account"
          value={note}
        />
      </div>
    </div>
  );
}
