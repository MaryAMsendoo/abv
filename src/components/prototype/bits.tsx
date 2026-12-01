"use client";

import Image from "next/image";
import { useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { formatNaira } from "@/lib/currency";
import { item, PAY_LABEL, saleSubtotal, saleTotal, type Channel, type Item, type Payment, type Sale } from "./data";
import { usePrototypeStore, useTerminalLabel } from "./store";

export type DateRange = { from: string; to: string; label: string; days: number };

const TODAY = "2026-12-01";
function shift(day: string, days: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}
export function rangeFor(preset: string, custom?: { from: string; to: string }): DateRange {
  const nice = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });
  const make = (from: string, to: string, name: string) => ({
    from,
    to,
    days: Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1,
    label: from === to ? `${name} · ${nice(from)}` : `${name} · ${nice(from)} – ${nice(to)}`,
  });
  if (preset === "today") return make(TODAY, TODAY, "Today");
  if (preset === "7") return make(shift(TODAY, -6), TODAY, "Last 7 days");
  if (preset === "month") return make("2026-12-01", TODAY, "This month");
  if (preset === "last-month") return make("2026-11-01", "2026-11-30", "Last month");
  if (preset === "custom" && custom?.from && custom.to && custom.from <= custom.to) return make(custom.from, custom.to, "Custom");
  return make(shift(TODAY, -29), TODAY, "Last 30 days");
}

/** Date filter used on every report: quick choices, or any from–to range. */
export function DateFilter({ value, onChange }: { value: DateRange; onChange: (range: DateRange) => void }) {
  const [preset, setPreset] = useState("30");
  const [custom, setCustom] = useState({ from: shift(TODAY, -13), to: TODAY });
  const control = "min-h-10 rounded-md border border-border bg-white px-3 text-sm";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor="date-preset">Dates</label>
      <select
        className={control}
        id="date-preset"
        onChange={(event) => {
          setPreset(event.target.value);
          onChange(rangeFor(event.target.value, custom));
        }}
        value={preset}
      >
        <option value="today">Today</option>
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="month">This month</option>
        <option value="last-month">Last month</option>
        <option value="custom">Custom dates…</option>
      </select>
      {preset === "custom" && (
        <>
          <input aria-label="From" className={control} max={custom.to} onChange={(event) => { const next = { ...custom, from: event.target.value }; setCustom(next); onChange(rangeFor("custom", next)); }} type="date" value={custom.from} />
          <span className="text-sm text-muted">to</span>
          <input aria-label="To" className={control} max={TODAY} min={custom.from} onChange={(event) => { const next = { ...custom, to: event.target.value }; setCustom(next); onChange(rangeFor("custom", next)); }} type="date" value={custom.to} />
        </>
      )}
      <span className="text-sm text-muted">{value.label}</span>
    </div>
  );
}

/** Sample report figures are for 30 days; other ranges scale them (prototype only). */
export function scaleFor(range: DateRange) {
  return range.days / 30;
}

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

const PAY_STYLE: Record<Payment["method"], string> = {
  paystack: "border-teal-200 bg-teal-50 text-teal-800",
  bank_transfer: "border-violet-200 bg-violet-50 text-violet-800",
  cash: "border-green-200 bg-green-50 text-green-800",
  pos: "border-slate-300 bg-slate-50 text-slate-800",
};

/** One badge per payment: Paystack, Bank transfer, Cash or POS (with its terminal). */
export function PaymentBadges({ payments, showAmounts = false }: { payments: Payment[]; showAmounts?: boolean }) {
  const { terminals } = usePrototypeStore();
  return (
    <span className="flex flex-wrap gap-1">
      {payments.map((payment, index) => (
        <span
          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${PAY_STYLE[payment.method]}`}
          key={`${payment.method}-${index}`}
          title={payment.reference ? `Reference ${payment.reference}` : undefined}
        >
          {payment.method === "pos" ? (terminals.find((terminal) => terminal.id === payment.terminal)?.name ?? "POS") : PAY_LABEL[payment.method]}
          {showAmounts && payments.length > 1 && <span className="font-normal">· {formatNaira(payment.amount)}</span>}
        </span>
      ))}
    </span>
  );
}

/** The receipt a customer gets: logo on top, the monogram faintly repeated behind. */
export function Receipt({ sale }: { sale: Sale }) {
  const terminalName = useTerminalLabel();
  const total = saleTotal(sale);
  const paid = sale.payments.reduce((sum, payment) => sum + payment.amount, 0);
  return (
    <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-lg border border-border bg-white text-foreground shadow-sm">
      {/* A few faint monograms, spaced well apart, like security paper. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-3 content-evenly justify-items-center gap-y-16 px-4 opacity-[0.06] mix-blend-multiply grayscale invert">
        {Array.from({ length: 9 }, (_, index) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" className={`size-14 -rotate-12 ${index % 2 ? "translate-y-10" : ""}`} key={index} src="/assets/logo-symbol.png" />
        ))}
      </div>
      <div className="relative">
        <div className="h-1.5 bg-linear-to-r from-brand-copper via-brand-gold to-brand-copper" />
        <div className="grid justify-items-center gap-1 px-6 pb-4 pt-5 text-center">
          <Image alt="Attractions by Vera" className="h-auto w-40" height={94} src="/assets/abv-logo.png" width={400} />
          <p className="text-xs text-muted">[Store address from Settings] · +234 803 785 8334</p>
        </div>
        <div className="mx-6 rounded-md bg-surface-subtle/90 px-4 py-3 text-xs">
          <div className="flex justify-between"><span className="text-muted">Receipt</span><strong>{sale.number}</strong></div>
          <div className="mt-1 flex justify-between"><span className="text-muted">Date</span><span>{new Date(sale.at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</span></div>
          <div className="mt-1 flex justify-between"><span className="text-muted">Served by</span><span>{sale.staff ?? "Online order"}</span></div>
          {sale.customer !== "Walk-in customer" && <div className="mt-1 flex justify-between"><span className="text-muted">Customer</span><span>{sale.customer}</span></div>}
        </div>

        <ul className="mx-6 mt-4 grid gap-3 text-sm">
          {sale.lines.map((line) => {
            const entry = item(line.sku);
            return (
              <li className="flex justify-between gap-3" key={line.sku}>
                <div className="min-w-0">
                  <p className="font-medium leading-5">{entry.product}</p>
                  <p className="text-xs text-muted">{entry.variant} · {line.qty} × {formatNaira(line.price)}</p>
                </div>
                <p className="font-medium tabular-nums">{formatNaira(line.qty * line.price)}</p>
              </li>
            );
          })}
        </ul>

        <div className="mx-6 mt-4 grid gap-1 border-t border-dashed border-border pt-3 text-sm">
          <p className="flex justify-between"><span className="text-muted">Subtotal</span><span className="tabular-nums">{formatNaira(saleSubtotal(sale))}</span></p>
          {sale.discount > 0 && <p className="flex justify-between"><span className="text-muted">Discount</span><span className="tabular-nums">−{formatNaira(sale.discount)}</span></p>}
          {sale.delivery > 0 && <p className="flex justify-between"><span className="text-muted">Delivery</span><span className="tabular-nums">{formatNaira(sale.delivery)}</span></p>}
        </div>
        <div className="mx-6 mt-2 flex items-baseline justify-between rounded-md bg-foreground px-4 py-3 text-white">
          <span className="text-sm font-semibold uppercase tracking-wider">Total</span>
          <span className="text-xl font-bold tabular-nums">{formatNaira(total)}</span>
        </div>

        <div className="mx-6 mt-4 grid gap-1.5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Paid by</p>
          {sale.payments.map((payment, index) => (
            <div className="flex justify-between gap-3" key={index}>
              <span>
                {payment.method === "pos" ? terminalName(payment.terminal) : PAY_LABEL[payment.method]}
                {payment.reference && <span className="block text-xs text-muted">Ref: {payment.reference}</span>}
              </span>
              <span className="tabular-nums">{formatNaira(payment.amount)}</span>
            </div>
          ))}
          {paid > total && <div className="flex justify-between"><span>Change given</span><span className="tabular-nums">{formatNaira(paid - total)}</span></div>}
        </div>

        <div className="mt-5 grid justify-items-center gap-1 border-t border-border px-6 py-4 text-center">
          <p className="text-sm font-semibold text-brand-copper">Thank you for shopping with us!</p>
          <p className="text-xs text-muted">Keep this receipt for exchanges · attractionsbyvera.com</p>
        </div>
      </div>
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

/** A stand-in barcode drawn from the code (the real build prints a scannable Code 128). */
export function Barcode({ code, className = "" }: { code: string; className?: string }) {
  const bars: number[] = [];
  for (const char of `*${code}*`) {
    const value = char.charCodeAt(0);
    bars.push(1 + (value % 3), 1 + ((value >> 2) % 2), 1 + ((value >> 3) % 3), 1);
  }
  let x = 0;
  const rects = bars.map((width, index) => {
    const rect = index % 2 === 0 ? <rect height="40" key={index} width={width} x={x} y="0" /> : null;
    x += width;
    return rect;
  });
  return (
    <svg aria-label={`Barcode ${code}`} className={className} preserveAspectRatio="none" role="img" viewBox={`0 0 ${x} 40`}>
      {rects}
    </svg>
  );
}

/** The sticker printed for each item (one per unit, or one per shelf). */
export function ItemLabel({ entry }: { entry: Item }) {
  return (
    <div className="grid w-56 gap-1 rounded-md border border-border bg-white p-3 text-foreground">
      <div className="flex items-center justify-between">
        <Image alt="" className="h-auto w-20" height={94} src="/assets/abv-logo.png" width={400} />
        <span className="text-sm font-bold tabular-nums">{formatNaira(entry.price)}</span>
      </div>
      <p className="truncate text-sm font-semibold leading-5">{entry.product}</p>
      <p className="text-xs text-muted">{entry.variant}</p>
      <Barcode className="mt-1 h-10 w-full" code={entry.sku} />
      <p className="text-center font-mono text-[0.625rem] tracking-wider">{entry.sku}</p>
    </div>
  );
}

/**
 * Camera scanning, shared by selling and receiving stock. Reads our own
 * label (the item's code) or a supplier barcode that was linked to an item.
 */
export function ScanModal({
  open,
  onClose,
  onFound,
  items,
  title = "Scan an item",
  hint,
}: {
  open: boolean;
  onClose: () => void;
  onFound: (sku: string) => void;
  items: Item[];
  title?: string;
  hint?: string;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  function find(value: string) {
    const wanted = value.trim().toLowerCase();
    const match = items.find((entry) => entry.sku.toLowerCase() === wanted || entry.supplierBarcode === value.trim());
    if (!match) {
      setError("No item has that code. If it's a supplier barcode, link it to the item first (Stock page).");
      return;
    }
    setError("");
    setCode("");
    onFound(match.sku);
  }
  return (
    <Modal description={hint ?? "Point the phone or tablet camera at the item's label. A USB or Bluetooth scanner works too."} onClose={onClose} open={open} size="md" title={title}>
      <div className="grid gap-4">
        <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-lg bg-[#121214]">
          <div className="relative h-1/2 w-3/4 rounded-md border-2 border-white/70">
            <div className="absolute inset-x-2 top-1/2 h-0.5 bg-red-500 shadow-[0_0_12px_2px_rgba(239,68,68,0.7)] motion-safe:animate-pulse" />
          </div>
          <p className="absolute bottom-3 text-xs text-white/70">Camera preview (in the real app)</p>
        </div>
        <Button
          onClick={() => {
            const pick = items[Math.floor(Math.random() * items.length)]!;
            find(pick.supplierBarcode && Math.random() > 0.5 ? pick.supplierBarcode : pick.sku);
          }}
          variant="secondary"
        >
          Simulate a scan
        </Button>
        <form
          className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            find(code);
          }}
        >
          <Input error={error} id="scan-code" label="Or type the code under the barcode" onChange={(event) => setCode(event.target.value)} placeholder="e.g. LUNA-TOTE-TAN or 6151100023456" value={code} />
          <Button type="submit" variant="outline">Find</Button>
        </form>
      </div>
    </Modal>
  );
}
