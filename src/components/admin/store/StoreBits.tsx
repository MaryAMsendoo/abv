"use client";

import Image from "next/image";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { formatNaira } from "@/lib/currency";
import { emailReceipt, optionsText, type StoreReceipt } from "@/services/storeSalesApi";

/** Kobo to "NGN 12,500" (whole naira, as everywhere in the admin). */
export function naira(kobo: number): string {
  // Whole naira as before; kobo shown only when there are any (NGN 32,155.50),
  // so a total is never rounded away from what's actually due.
  if (Math.round(kobo) % 100 === 0) return formatNaira(kobo / 100);
  return `NGN ${new Intl.NumberFormat("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(kobo / 100)}`;
}

export function timeOf(at: string): string {
  return new Date(at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
}

export function dateTimeOf(at: string): string {
  return new Date(at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
}

/** "Balanced", "Short by …" or "Over by …" for a counted minus expected amount. */
export function Difference({ kobo }: { kobo: number }) {
  if (kobo === 0) return <span className="font-semibold text-success">Balanced</span>;
  return kobo < 0 ? (
    <span className="font-semibold text-danger">Short by {naira(-kobo)}</span>
  ) : (
    <span className="font-semibold text-[#70581c]">Over by {naira(kobo)}</span>
  );
}

const PAY_STYLE = {
  paystack: "border-teal-200 bg-teal-50 text-teal-800",
  bank_transfer: "border-violet-200 bg-violet-50 text-violet-800",
  cash: "border-green-200 bg-green-50 text-green-800",
  pos: "border-slate-300 bg-slate-50 text-slate-800",
  cash_on_delivery: "border-green-200 bg-green-50 text-green-800",
} as const;

export type PaymentBadgeInput = {
  method: keyof typeof PAY_STYLE;
  amountKobo?: number;
  /** POS terminal name. */
  terminal?: string | null;
  reference?: string | null;
};

const PAY_LABEL: Record<keyof typeof PAY_STYLE, string> = {
  paystack: "Paystack",
  bank_transfer: "Bank transfer",
  cash: "Cash",
  pos: "POS",
  cash_on_delivery: "Cash on delivery",
};

/** One badge per payment: Paystack, Bank transfer, Cash, or the POS terminal's name. */
export function PaymentBadges({ payments, showAmounts = false }: { payments: PaymentBadgeInput[]; showAmounts?: boolean }) {
  return (
    <span className="flex flex-wrap gap-1">
      {payments.map((payment, index) => (
        <span
          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${PAY_STYLE[payment.method]}`}
          key={`${payment.method}-${index}`}
          title={payment.reference ? `Reference ${payment.reference}` : undefined}
        >
          {payment.method === "pos" ? (payment.terminal ?? "POS") : PAY_LABEL[payment.method]}
          {showAmounts && payments.length > 1 && payment.amountKobo !== undefined && (
            <span className="font-normal">· {naira(payment.amountKobo)}</span>
          )}
        </span>
      ))}
    </span>
  );
}

/** The receipt the customer gets: logo on top, a few faint monograms behind. */
export function Receipt({ receipt }: { receipt: StoreReceipt }) {
  const paid = receipt.payments.reduce((sum, payment) => sum + (payment.tenderedKobo ?? payment.amountKobo), 0);
  const change = paid - receipt.totalKobo;
  const walkIn = !receipt.customerName || receipt.customerName === "Walk-in customer";
  return (
    <div className="receipt-printable relative mx-auto w-full max-w-sm overflow-hidden rounded-lg border border-border bg-white text-foreground shadow-sm">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 grid grid-cols-3 content-evenly justify-items-center gap-y-16 px-4 opacity-[0.06] mix-blend-multiply grayscale invert"
      >
        {Array.from({ length: 9 }, (_, index) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" className={`size-14 -rotate-12 ${index % 2 ? "translate-y-10" : ""}`} key={index} src="/assets/logo-symbol.png" />
        ))}
      </div>
      <div className="relative">
        <div className="h-1.5 bg-linear-to-r from-brand-copper via-brand-gold to-brand-copper" />
        <div className="grid justify-items-center gap-1 px-6 pb-4 pt-5 text-center">
          <Image alt={receipt.store.name || "Attractions by Vera"} className="h-auto w-40" height={94} src="/assets/abv-logo.png" width={400} />
          <p className="text-xs text-muted">{[receipt.store.address, receipt.store.phone].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="mx-6 rounded-md bg-surface-subtle/90 px-4 py-3 text-xs">
          <div className="flex justify-between gap-3"><span className="text-muted">Receipt</span><strong>{receipt.orderNumber}</strong></div>
          <div className="mt-1 flex justify-between gap-3"><span className="text-muted">Date</span><span>{dateTimeOf(receipt.createdAt)}</span></div>
          <div className="mt-1 flex justify-between gap-3"><span className="text-muted">Served by</span><span>{receipt.servedBy}</span></div>
          {!walkIn && <div className="mt-1 flex justify-between gap-3"><span className="text-muted">Customer</span><span>{receipt.customerName}</span></div>}
        </div>

        <ul className="mx-6 mt-4 grid gap-3 text-sm">
          {receipt.lines.map((line, index) => (
            <li className="flex justify-between gap-3" key={index}>
              <div className="min-w-0">
                <p className="font-medium leading-5">{line.productName}</p>
                <p className="text-xs text-muted">
                  {[optionsText(line.options), `${line.quantity} × ${naira(line.unitPriceKobo)}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <p className="font-medium tabular-nums">{naira(line.lineTotalKobo)}</p>
            </li>
          ))}
        </ul>

        <div className="mx-6 mt-4 grid gap-1 border-t border-dashed border-border pt-3 text-sm">
          <p className="flex justify-between"><span className="text-muted">Subtotal</span><span className="tabular-nums">{naira(receipt.subtotalKobo)}</span></p>
          {receipt.discountKobo > 0 && (
            <p className="flex justify-between"><span className="text-muted">Discount</span><span className="tabular-nums">−{naira(receipt.discountKobo)}</span></p>
          )}
        </div>
        <div className="mx-6 mt-2 flex items-baseline justify-between rounded-md bg-foreground px-4 py-3 text-white">
          <span className="text-sm font-semibold uppercase tracking-wider">Total</span>
          <span className="text-xl font-bold tabular-nums">{naira(receipt.totalKobo)}</span>
        </div>

        <div className="mx-6 mt-4 grid gap-1.5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Paid by</p>
          {receipt.payments.map((payment, index) => (
            <div className="flex justify-between gap-3" key={index}>
              <span>
                {payment.method === "pos" ? `POS · ${payment.terminal ?? ""}` : "Cash"}
                {payment.reference && <span className="block text-xs text-muted">Ref: {payment.reference}</span>}
              </span>
              <span className="tabular-nums">{naira(payment.tenderedKobo ?? payment.amountKobo)}</span>
            </div>
          ))}
          {change > 0 && (
            <div className="flex justify-between"><span>Change given</span><span className="tabular-nums">{naira(change)}</span></div>
          )}
        </div>

        <div className="mt-5 grid justify-items-center gap-1 border-t border-border px-6 py-4 text-center">
          <p className="text-sm font-semibold text-brand-copper">Thank you for shopping with us!</p>
          <p className="text-xs text-muted">Keep this receipt for exchanges · attractionsbyvera.com</p>
        </div>
      </div>
    </div>
  );
}

/** Print it, save it as a PDF (from the print dialog), email it or send it on WhatsApp. */
export function ReceiptActions({ receipt, phone }: { receipt: StoreReceipt; phone?: string }) {
  const toast = useToast();
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);

  async function sendEmail() {
    const to = email.trim();
    if (!to) return;
    setSending(true);
    try {
      const result = await emailReceipt(receipt.orderId, to);
      toast(result.queued ? `Receipt sent to ${to}.` : `This receipt was already sent to ${to}.`, { tone: result.queued ? "success" : "info", title: "Email" });
      setEmailOpen(false);
      setEmail("");
    } catch (error) {
      toast(error instanceof Error ? error.message : "The email couldn't be sent.", { tone: "error", title: "Email" });
    } finally {
      setSending(false);
    }
  }

  const action =
    "inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-white px-3 text-sm font-semibold hover:bg-surface";

  function print() {
    document.body.classList.add("print-receipt");
    const done = () => {
      document.body.classList.remove("print-receipt");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  }

  const digits = (phone ?? "").replace(/\D/g, "");
  const waNumber = digits.length >= 10 ? `234${digits.slice(-10)}` : "";
  const text = [
    `${receipt.store.name || "Attractions by Vera"}: receipt ${receipt.orderNumber}`,
    dateTimeOf(receipt.createdAt),
    "",
    ...receipt.lines.map((line) => `${line.quantity} × ${line.productName}${Object.keys(line.options).length ? ` (${optionsText(line.options)})` : ""}: ${naira(line.lineTotalKobo)}`),
    ...(receipt.discountKobo > 0 ? [`Discount: −${naira(receipt.discountKobo)}`] : []),
    `Total: ${naira(receipt.totalKobo)}`,
    "",
    "Thank you for shopping with us!",
  ].join("\n");

  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button className={action} onClick={print} type="button">Print</button>
        <button className={action} onClick={print} title="Choose “Save as PDF” in the print window" type="button">Save PDF</button>
        <button aria-expanded={emailOpen} className={action} onClick={() => setEmailOpen((current) => !current)} type="button">Email</button>
        <a className={action} href={`https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`} rel="noopener noreferrer" target="_blank">
          WhatsApp
        </a>
      </div>
      {emailOpen && (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void sendEmail();
          }}
        >
          <label className="sr-only" htmlFor={`receipt-email-${receipt.orderId}`}>Customer's email</label>
          <input
            autoFocus
            className="min-h-11 flex-1 rounded-md border border-border bg-surface px-3 text-sm"
            id={`receipt-email-${receipt.orderId}`}
            inputMode="email"
            maxLength={254}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="customer@example.com"
            type="email"
            value={email}
          />
          <button className={`${action} bg-foreground text-white hover:bg-foreground/90`} disabled={sending || !email.trim()} type="submit">
            {sending ? "Sending…" : "Send"}
          </button>
        </form>
      )}
    </div>
  );
}
