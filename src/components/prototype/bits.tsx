"use client";

import { useToast } from "@/components/ui/Toast";
import { formatNaira } from "@/lib/currency";
import { item, PAY_LABEL, saleSubtotal, saleTotal, type Channel, type Sale } from "./data";

export type ChannelFilter = "all" | Channel;

/** All / Online / In-store switch used on every report. */
export function ChannelTabs({ value, onChange }: { value: ChannelFilter; onChange: (value: ChannelFilter) => void }) {
  const options: Array<[ChannelFilter, string]> = [
    ["all", "All sales"],
    ["online", "Online"],
    ["in_store", "In-store"],
  ];
  return (
    <div aria-label="Sales channel" className="inline-flex rounded-lg border border-border bg-white p-1" role="group">
      {options.map(([key, label]) => (
        <button
          aria-pressed={value === key}
          className={`min-h-9 rounded-md px-3.5 text-sm font-medium transition-colors ${
            value === key ? "bg-foreground text-white" : "text-muted hover:text-foreground"
          }`}
          key={key}
          onClick={() => onChange(key)}
          type="button"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Excel + PDF download buttons. In the prototype they explain what the file holds. */
export function ExportButtons({ what, sheets }: { what: string; sheets: string }) {
  const toast = useToast();
  const button =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-white px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface";
  return (
    <div className="flex flex-wrap gap-2">
      <button
        className={button}
        onClick={() => toast(`Downloads ${what} as an Excel file with sheets: ${sheets}.`, { tone: "info", title: "Excel export" })}
        type="button"
      >
        <span className="grid size-5 place-items-center rounded-sm bg-[#1d6f42] text-[0.625rem] font-bold text-white">X</span>
        Excel
      </button>
      <button
        className={button}
        onClick={() => toast(`Downloads ${what} as a branded PDF, ready to print or share.`, { tone: "info", title: "PDF export" })}
        type="button"
      >
        <span className="grid size-5 place-items-center rounded-sm bg-[#c8302c] text-[0.5625rem] font-bold text-white">PDF</span>
        PDF
      </button>
    </div>
  );
}

/** "+12%" in green or "−5%" in red, compared with the previous period. */
export function Delta({ value }: { value: number }) {
  const up = value >= 0;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${up ? "text-success" : "text-danger"}`}>
      {up ? "▲" : "▼"} {Math.abs(value).toFixed(1)}%
      <span className="font-normal text-muted">vs previous 30 days</span>
    </span>
  );
}

export function ChannelBadge({ channel }: { channel: Channel }) {
  return channel === "in_store" ? (
    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[#b85c28]/10 px-2.5 py-1 text-xs font-semibold text-brand-copper">In-store</span>
  ) : (
    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">Online</span>
  );
}

/** The receipt a customer gets after an in-store sale. */
export function Receipt({ sale }: { sale: Sale }) {
  const paid = sale.payments.reduce((sum, payment) => sum + payment.amount, 0);
  return (
    <div className="mx-auto w-full max-w-sm rounded-md border border-dashed border-border bg-white p-5 font-mono text-[0.8125rem] leading-6 text-foreground">
      <div className="text-center">
        <p className="text-base font-bold tracking-wide">ATTRACTIONS BY VERA</p>
        <p className="text-muted">[Store address from Settings]</p>
        <p className="text-muted">+234 803 785 8334</p>
      </div>
      <div className="my-3 border-t border-dashed border-border" />
      <p>Receipt: {sale.number}</p>
      <p>{new Date(sale.at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</p>
      <p>Served by: {sale.staff ?? "Online"}</p>
      {sale.customer !== "Walk-in customer" && <p>Customer: {sale.customer}</p>}
      <div className="my-3 border-t border-dashed border-border" />
      {sale.lines.map((line) => {
        const entry = item(line.sku);
        return (
          <div className="mb-1.5" key={line.sku}>
            <p>{entry.product}</p>
            <p className="flex justify-between text-muted">
              <span>
                {entry.variant} · {line.qty} × {formatNaira(line.price)}
              </span>
              <span className="text-foreground">{formatNaira(line.qty * line.price)}</span>
            </p>
          </div>
        );
      })}
      <div className="my-3 border-t border-dashed border-border" />
      <p className="flex justify-between"><span>Subtotal</span><span>{formatNaira(saleSubtotal(sale))}</span></p>
      {sale.discount > 0 && (
        <p className="flex justify-between"><span>Discount</span><span>−{formatNaira(sale.discount)}</span></p>
      )}
      <p className="flex justify-between text-base font-bold"><span>TOTAL</span><span>{formatNaira(saleTotal(sale))}</span></p>
      <div className="my-3 border-t border-dashed border-border" />
      {sale.payments.map((payment) => (
        <p className="flex justify-between" key={payment.method}>
          <span>
            {PAY_LABEL[payment.method]}
            {payment.reference ? ` (${payment.reference})` : ""}
          </span>
          <span>{formatNaira(payment.amount)}</span>
        </p>
      ))}
      {paid > saleTotal(sale) && (
        <p className="flex justify-between"><span>Change</span><span>{formatNaira(paid - saleTotal(sale))}</span></p>
      )}
      <div className="my-3 border-t border-dashed border-border" />
      <p className="text-center text-muted">Thank you for shopping with us!</p>
      <p className="text-center text-muted">attractionsbyvera.com</p>
    </div>
  );
}

/** Print / PDF / email / WhatsApp actions under a receipt. */
export function ReceiptActions({ sale }: { sale: Sale }) {
  const toast = useToast();
  const action = "inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-white px-3 text-sm font-semibold hover:bg-surface";
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <button className={action} onClick={() => toast("Opens the print dialog with this receipt (works with small receipt printers too).", { tone: "info", title: "Print" })} type="button">Print</button>
      <button className={action} onClick={() => toast(`Downloads ${sale.number}.pdf.`, { tone: "info", title: "PDF receipt" })} type="button">PDF</button>
      <button className={action} onClick={() => toast("Emails the receipt to the customer's address, if one was given.", { tone: "info", title: "Email" })} type="button">Email</button>
      <button className={action} onClick={() => toast("Opens WhatsApp with the receipt link ready to send to the customer's phone.", { tone: "info", title: "WhatsApp" })} type="button">WhatsApp</button>
    </div>
  );
}
