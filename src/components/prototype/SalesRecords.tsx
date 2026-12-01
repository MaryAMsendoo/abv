"use client";

import { useMemo, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Modal } from "@/components/admin/ui/Modal";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { formatNaira } from "@/lib/currency";
import { item, paymentSummary, SALES, saleTotal, type Sale } from "./data";
import { ChannelBadge, ChannelTabs, ExportButtons, Receipt, ReceiptActions, type ChannelFilter } from "./bits";

export function SalesRecords() {
  const [channel, setChannel] = useState<ChannelFilter>("all");
  const [method, setMethod] = useState("all");
  const [open, setOpen] = useState<Sale | null>(null);

  const rows = useMemo(
    () =>
      SALES.filter((sale) => channel === "all" || sale.channel === channel).filter(
        (sale) => method === "all" || sale.payments.some((payment) => payment.method === method),
      ),
    [channel, method],
  );
  const total = rows.reduce((sum, sale) => sum + saleTotal(sale), 0);
  const inStore = rows.filter((sale) => sale.channel === "in_store");

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Store sales"
        title="Sales records"
        description="Every sale in one place: online orders and sales made at the shop."
        action={<ExportButtons sheets="Sales, Items sold, Payments" what="these sales" />}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ChannelTabs onChange={setChannel} value={channel} />
        <div className="w-56">
          <Select id="method" label="Payment" onChange={(event) => setMethod(event.target.value)} value={method}>
            <option value="all">All payments</option>
            <option value="cash">Cash</option>
            <option value="pos">POS</option>
            <option value="paystack">Paystack</option>
            <option value="bank_transfer">Bank transfer</option>
          </Select>
        </div>
      </div>
      <StatGrid>
        <StatCard hint={`${rows.length} sales`} label="Total" value={formatNaira(total)} />
        <StatCard hint={`${inStore.length} sales at the shop`} label="In-store" value={formatNaira(inStore.reduce((s, x) => s + saleTotal(x), 0))} />
        <StatCard hint="Needs a stock recount" label="Flagged" value={String(rows.filter((sale) => sale.stockFlag).length)} />
        <StatCard hint="Given at the counter or by coupon" label="Discounts" value={formatNaira(rows.reduce((s, x) => s + x.discount, 0))} />
      </StatGrid>
      <DataTable
        caption="Sales"
        columns={[
          {
            id: "number",
            header: "Sale",
            render: (sale) => (
              <button className="whitespace-nowrap font-semibold text-brand-copper hover:underline" onClick={() => setOpen(sale)} type="button">
                {sale.number}
              </button>
            ),
          },
          { id: "at", header: "Date", hideBelow: "md", render: (sale) => new Date(sale.at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }) },
          { id: "channel", header: "Channel", render: (sale) => <ChannelBadge channel={sale.channel} /> },
          { id: "customer", header: "Customer", hideBelow: "sm", render: (sale) => sale.customer },
          { id: "items", header: "Items", hideBelow: "lg", render: (sale) => sale.lines.map((line) => `${line.qty}× ${item(line.sku).product}`).join(", ") },
          { id: "pay", header: "Payment", hideBelow: "sm", render: (sale) => paymentSummary(sale) },
          { id: "total", header: "Total", cellClass: "tabular-nums font-semibold whitespace-nowrap", render: (sale) => formatNaira(saleTotal(sale)) },
          { id: "by", header: "Recorded by", hideBelow: "lg", cellClass: "whitespace-nowrap", render: (sale) => sale.staff ?? "—" },
          {
            id: "flags",
            header: "",
            render: (sale) => (
              <span className="flex flex-wrap gap-1">
                {sale.stockFlag && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">Stock</span>}
                {sale.discount > 0 && <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold">Discount</span>}
              </span>
            ),
          },
        ]}
        rowKey={(sale) => sale.number}
        rows={rows}
      />
      <Modal onClose={() => setOpen(null)} open={Boolean(open)} size="md" title={open ? `Sale ${open.number}` : ""}>
        {open && (
          <div className="grid gap-4">
            {open.discountReason && <p className="text-sm text-muted">Discount reason: {open.discountReason}</p>}
            <Receipt sale={open} />
            <ReceiptActions sale={open} />
          </div>
        )}
      </Modal>
    </div>
  );
}
