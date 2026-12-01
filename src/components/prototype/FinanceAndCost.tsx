"use client";

import Image from "next/image";
import { useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NumberInput } from "@/components/ui/NumberInput";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { formatNaira } from "@/lib/currency";
import { CATEGORY_STATS } from "./data";
import { ChannelTabs, DateFilter, Delta, ExportButtons, PaymentBadges, rangeFor, scaleFor, type ChannelFilter } from "./bits";
import { EmptyState } from "@/components/ui/EmptyState";
import { usePrototypeStore } from "./store";

const METHODS = [
  { key: "paystack", payment: { method: "paystack" as const, amount: 0 }, channel: "online", count: 64, amount: 2_640_000, fees: 39_600, note: "Card / bank / USSD via Paystack" },
  { key: "bank_transfer", payment: { method: "bank_transfer" as const, amount: 0 }, channel: "online", count: 11, amount: 655_000, fees: 0, note: "Receipts approved by staff" },
  { key: "cash", payment: { method: "cash" as const, amount: 0 }, channel: "in_store", count: 38, amount: 712_500, fees: 0, note: "Cash drawer" },
  { key: "pos-1", payment: { method: "pos" as const, amount: 0, terminal: "pos-1" }, channel: "in_store", count: 17, amount: 498_000, fees: 2_490, note: "Front counter" },
  { key: "pos-2", payment: { method: "pos" as const, amount: 0, terminal: "pos-2" }, channel: "in_store", count: 9, amount: 276_000, fees: 1_380, note: "Shoe section" },
  { key: "pos-3", payment: { method: "pos" as const, amount: 0, terminal: "pos-3" }, channel: "in_store", count: 3, amount: 75_000, fees: 375, note: "Manager's desk" },
];

export function FinanceProto() {
  const { can, terminals } = usePrototypeStore();
  const [channel, setChannel] = useState<ChannelFilter>("all");
  const [range, setRange] = useState(() => rangeFor("30"));
  const scale = scaleFor(range);
  const rows = METHODS.filter((method) => channel === "all" || method.channel === channel).map((row) => ({
    ...row,
    count: Math.max(Math.round(row.count * scale), 1),
    amount: Math.round(row.amount * scale),
    fees: Math.round(row.fees * scale),
    note: row.payment.method === "pos" ? (terminals.find((terminal) => terminal.id === row.key)?.location ?? row.note) : row.note,
  }));
  const received = rows.reduce((sum, row) => sum + row.amount, 0);
  const fees = rows.reduce((sum, row) => sum + row.fees, 0);
  const sales = CATEGORY_STATS.reduce((sum, row) => sum + (channel === "all" ? row.sales : channel === "online" ? row.online : row.inStore), 0) * scale;
  const cost = CATEGORY_STATS.reduce((sum, row) => {
    const part = channel === "all" ? row.sales : channel === "online" ? row.online : row.inStore;
    return sum + row.cost * (part / row.sales);
  }, 0) * scale;
  const profit = Math.round(sales - cost - fees);
  const online = Math.round(METHODS.filter((row) => row.channel === "online").reduce((sum, row) => sum + row.amount, 0) * scale);
  const inStore = Math.round(METHODS.filter((row) => row.channel === "in_store").reduce((sum, row) => sum + row.amount, 0) * scale);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Finance"
        title="Finance"
        description="Money received online (Paystack, bank transfer) and at the shop (cash, each POS), fees, and profit after cost price. Download any period as Excel or PDF."
        action={<ExportButtons sheets="Summary, Payments, By POS terminal, Daily totals, Refunds, Cash-ups" what="the finance report" />}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChannelTabs onChange={setChannel} value={channel} />
        <DateFilter onChange={setRange} value={range} />
      </div>
      <StatGrid>
        <StatCard hint={`Online ${formatNaira(online)} · In-store ${formatNaira(inStore)}`} label="Money received" trend={<Delta value={9.4} />} value={formatNaira(received)} />
        <StatCard hint="Paystack and POS charges" label="Fees" value={formatNaira(fees)} />
        {can.seeCost ? (
          <StatCard hint="Sales − cost price − fees" label="Profit" value={formatNaira(profit)} />
        ) : (
          <StatCard hint="Money received minus fees" label="Received after fees" value={formatNaira(received - fees)} />
        )}
        <StatCard hint="Closed tills that didn't balance" label="Till differences" value={channel === "online" ? "—" : `${formatNaira(1000)} short`} />
      </StatGrid>
      {!can.seeCost && <p className="rounded-md bg-surface px-4 py-2.5 text-xs text-muted">Profit and cost figures are shown to the Super Admin only.</p>}
      <DataTable
        caption="Money received by payment method"
        columns={[
          { id: "method", header: "Paid by", render: (row) => <PaymentBadges payments={[row.payment]} /> },
          { id: "note", header: "Details", hideBelow: "md", render: (row) => row.note },
          { id: "channel", header: "Channel", hideBelow: "sm", render: (row) => (row.channel === "online" ? "Online" : "In-store") },
          { id: "count", header: "Payments", cellClass: "tabular-nums", render: (row) => row.count },
          { id: "amount", header: "Received", cellClass: "tabular-nums font-semibold", render: (row) => formatNaira(row.amount) },
          { id: "fees", header: "Fees", hideBelow: "md", cellClass: "tabular-nums", render: (row) => (row.fees ? formatNaira(row.fees) : "—") },
        ]}
        rowKey={(row) => row.key}
        rows={rows}
      />
      <Card>
        <h2 className="text-lg font-semibold">What the exports contain</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-md border border-border p-4">
            <p className="font-semibold">Excel (.xlsx)</p>
            <ul className="mt-2 grid gap-1 text-sm text-muted">
              <li>• <strong className="text-foreground">Summary</strong>: totals, fees, profit, online vs in-store</li>
              <li>• <strong className="text-foreground">Payments</strong>: every payment with its method, terminal and reference</li>
              <li>• <strong className="text-foreground">By POS terminal</strong>: totals per POS, per day</li>
              <li>• <strong className="text-foreground">Daily totals</strong>, <strong className="text-foreground">Refunds</strong> and <strong className="text-foreground">Cash-ups</strong></li>
            </ul>
            <p className="mt-2 text-xs text-muted">Real numbers and dates, so you can sort, filter and add your own formulas.</p>
          </div>
          <div className="rounded-md border border-border p-4">
            <p className="font-semibold">PDF</p>
            <ul className="mt-2 grid gap-1 text-sm text-muted">
              <li>• Branded with the logo and the period</li>
              <li>• Summary figures, then tables by method, by POS and by day</li>
              <li>• Page numbers and “generated by / on” in the footer</li>
            </ul>
            <p className="mt-2 text-xs text-muted">Ready to print or send to an accountant.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}

const SIZES = ["S", "M", "L"];
type Colour = { name: string; price: string; cost: string; units: Record<string, string> };

/**
 * How cost price fits the existing product page: next to Price on each
 * colour's first photo (the first colour uses the main price and main cost).
 */
export function CostPrice() {
  const { can } = usePrototypeStore();
  if (!can.seeCost) {
    return <EmptyState description="Cost prices are visible to the Super Admin only. Other admins see the product page without the cost fields." title="Super Admin only" />;
  }
  return <CostPriceEditor />;
}

function CostPriceEditor() {
  const toast = useToast();
  const [mainPrice, setMainPrice] = useState("28500");
  const [mainCost, setMainCost] = useState("15000");
  const [colours, setColours] = useState<Colour[]>([
    { name: "Black", price: "", cost: "", units: { S: "3", M: "5", L: "2" } },
    { name: "Brown", price: "32000", cost: "18500", units: { S: "0", M: "2", L: "1" } },
  ]);
  const field = "min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm tabular-nums focus:border-brand-copper";

  function margin(price: number, cost: number) {
    if (!price || !cost) return null;
    return ((price - cost) / price) * 100;
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Products"
        title="Cost price"
        description="Cost price goes in the same places as price on the product page you already use: a main cost for the product, and a different cost for a colour only if it differs. Only the Super Admin sees cost prices."
      />
      <Card className="grid gap-5">
        <div>
          <p className="text-xs text-muted">Product page · excerpt</p>
          <h2 className="text-lg font-semibold">Classic leather jacket</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-sm font-medium">
            Price (NGN)
            <NumberInput className={field} decimal onChange={(event) => setMainPrice(event.target.value)} value={mainPrice} />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            <span>Cost price (NGN) <span className="rounded bg-brand-gold/20 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-[#70581c]">New</span></span>
            <NumberInput className={field} decimal onChange={(event) => setMainCost(event.target.value)} value={mainCost} />
          </label>
          <div className="grid content-end">
            {margin(Number(mainPrice), Number(mainCost)) !== null && (
              <p className="rounded-md bg-surface px-3 py-2.5 text-sm">
                Profit each <strong className="tabular-nums">{formatNaira(Number(mainPrice) - Number(mainCost))}</strong> ·{" "}
                <strong className={margin(Number(mainPrice), Number(mainCost))! < 20 ? "text-amber-700" : "text-success"}>{margin(Number(mainPrice), Number(mainCost))!.toFixed(0)}% margin</strong>
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {colours.map((colour, index) => {
            const price = index === 0 ? Number(mainPrice) : Number(colour.price || mainPrice);
            const cost = index === 0 ? Number(mainCost) : Number(colour.cost || mainCost);
            const m = margin(price, cost);
            const update = (patch: Partial<Colour>) => setColours((current) => current.map((entry, position) => (position === index ? { ...entry, ...patch } : entry)));
            return (
              <div className="grid gap-3 rounded-lg border border-border p-3" key={colour.name}>
                <div className="flex gap-3">
                  <Image alt="" className="size-20 rounded-md bg-surface object-cover" height={160} src="/assets/jacket.png" width={160} />
                  <div className="grid gap-1">
                    <p className="text-xs font-medium">Colour or style</p>
                    <p className="font-semibold">{colour.name}</p>
                    {m !== null && <p className={`text-xs font-semibold ${m < 20 ? "text-amber-700" : "text-success"}`}>{m.toFixed(0)}% margin</p>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="grid gap-1 text-xs font-medium">
                    Price (NGN)
                    {index === 0 ? (
                      <span className="min-h-10 rounded-md border border-dashed border-border px-3 py-2.5 text-sm font-normal text-muted">Main price</span>
                    ) : (
                      <NumberInput className={field} decimal onChange={(event) => update({ price: event.target.value })} placeholder="Main price" value={colour.price} />
                    )}
                  </label>
                  <label className="grid gap-1 text-xs font-medium">
                    Cost price (NGN)
                    {index === 0 ? (
                      <span className="min-h-10 rounded-md border border-dashed border-border px-3 py-2.5 text-sm font-normal text-muted">Main cost</span>
                    ) : (
                      <NumberInput className={field} decimal onChange={(event) => update({ cost: event.target.value })} placeholder="Main cost" value={colour.cost} />
                    )}
                  </label>
                </div>
                <fieldset className="grid gap-1">
                  <legend className="text-xs font-medium">Units in stock per size</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {SIZES.map((size) => (
                      <label className="grid gap-0.5 text-center" key={size}>
                        <span className="text-xs font-semibold">{size}</span>
                        <NumberInput className={`${field} px-2 text-center`} onChange={(event) => update({ units: { ...colour.units, [size]: event.target.value } })} value={colour.units[size] ?? ""} />
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            );
          })}
        </div>
        <ul className="grid gap-1 rounded-md bg-surface-subtle px-4 py-3 text-xs leading-5 text-muted">
          <li>• Each sale saves the cost price at that moment, so changing a cost later never changes past profit.</li>
          <li>• Products without a cost price are listed as “cost missing” in reports and left out of profit.</li>
          <li>• Margins under 20% show in amber.</li>
        </ul>
        <Button className="justify-self-end" onClick={() => toast("Product saved.", { tone: "success" })} variant="secondary">Save</Button>
      </Card>
    </div>
  );
}
