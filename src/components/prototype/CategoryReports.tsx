"use client";

import Link from "next/link";
import { useState } from "react";
import { DataTable, type TableColumn } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { TrendChart } from "@/components/admin/ui/TrendChart";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";
import { formatNaira } from "@/lib/currency";
import { CATEGORY_STATS, categoryName, item, pctChange, type CategoryStats } from "./data";
import { ChannelTabs, DateFilter, Delta, ExportButtons, rangeFor, scaleFor, type ChannelFilter } from "./bits";
import { usePrototypeStore } from "./store";

/** Figures for one category, narrowed to a channel and a date range. Cost is shared out by sales. */
function view(stats: CategoryStats, channel: ChannelFilter, scale: number) {
  const full = channel === "all" ? stats.sales : channel === "online" ? stats.online : stats.inStore;
  const share = stats.sales ? full / stats.sales : 0;
  const sales = Math.round(full * scale);
  const cost = Math.round(stats.cost * share * scale);
  const previous = Math.round(stats.previousSales * share * scale);
  const profit = sales - cost;
  return {
    sales,
    previous,
    units: Math.max(Math.round(stats.units * share * scale), sales > 0 ? 1 : 0),
    profit,
    margin: sales ? (profit / sales) * 100 : 0,
    change: pctChange(sales, previous),
  };
}

function CostNote() {
  return <p className="rounded-md bg-surface px-4 py-2.5 text-xs text-muted">Profit, margin and cost figures are shown to the Super Admin only.</p>;
}

export function CategoryOverview() {
  const { can } = usePrototypeStore();
  const [channel, setChannel] = useState<ChannelFilter>("all");
  const [range, setRange] = useState(() => rangeFor("30"));
  const scale = scaleFor(range);
  const rows = CATEGORY_STATS.map((stats) => ({ stats, ...view(stats, channel, scale) })).sort((a, b) => b.sales - a.sales);
  const totals = rows.reduce(
    (sum, row) => ({ sales: sum.sales + row.sales, profit: sum.profit + row.profit, previous: sum.previous + row.previous, units: sum.units + row.units }),
    { sales: 0, profit: 0, previous: 0, units: 0 },
  );
  const best = [...rows].sort((a, b) => b.change - a.change)[0]!;

  type Row = (typeof rows)[number];
  const columns: TableColumn<Row>[] = [
    { id: "name", header: "Category", render: (row) => <Link className="font-semibold text-brand-copper hover:underline" href={`/prototype/reports/categories/${row.stats.slug}`}>{categoryName(row.stats.slug)}</Link> },
    { id: "sales", header: "Sales", cellClass: "tabular-nums", render: (row) => formatNaira(row.sales) },
    { id: "units", header: "Units", hideBelow: "sm", cellClass: "tabular-nums", render: (row) => row.units },
    ...(can.seeCost
      ? [
          { id: "profit", header: "Profit", hideBelow: "md" as const, cellClass: "tabular-nums", render: (row: Row) => formatNaira(row.profit) },
          { id: "margin", header: "Margin", hideBelow: "md" as const, cellClass: "tabular-nums", render: (row: Row) => `${row.margin.toFixed(1)}%` },
        ]
      : []),
    {
      id: "change",
      header: "vs previous",
      cellClass: "tabular-nums",
      render: (row) => <span className={`font-semibold ${row.change >= 0 ? "text-success" : "text-danger"}`}>{row.change >= 0 ? "▲" : "▼"} {Math.abs(row.change).toFixed(1)}%</span>,
    },
  ];

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Reports"
        title="Sales by category"
        description="How each category is selling for the dates you pick, compared with the same length of time just before. Open a category for its full report."
        action={<ExportButtons sheets="Categories, Products, Weekly trend" what="the category report" />}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChannelTabs onChange={setChannel} value={channel} />
        <DateFilter onChange={setRange} value={range} />
      </div>
      <StatGrid>
        <StatCard label="Sales" trend={<Delta value={pctChange(totals.sales, totals.previous)} />} value={formatNaira(totals.sales)} />
        <StatCard hint="Items sold" label="Units" value={String(totals.units)} />
        {can.seeCost ? (
          <StatCard hint={`${((totals.profit / totals.sales) * 100).toFixed(1)}% margin · sales minus cost`} label="Profit" value={formatNaira(totals.profit)} />
        ) : (
          <StatCard hint="Average per item sold" label="Average price" value={formatNaira(Math.round(totals.sales / Math.max(totals.units, 1)))} />
        )}
        <StatCard hint={`${best.change >= 0 ? "+" : ""}${best.change.toFixed(1)}% vs the period before`} label="Fastest growing" value={categoryName(best.stats.slug)} />
      </StatGrid>
      {!can.seeCost && <CostNote />}

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Share of sales</h2>
        <div className="grid gap-3">
          {rows.map((row) => (
            <div className="grid grid-cols-[7rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm" key={row.stats.slug}>
              <span className="truncate">{categoryName(row.stats.slug)}</span>
              <span className="h-3 overflow-hidden rounded-full bg-surface">
                <span className="block h-full rounded-full bg-brand-copper/85" style={{ width: `${(row.sales / rows[0]!.sales) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">{((row.sales / totals.sales) * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </Card>

      <DataTable caption="Category sales and change" columns={columns} rowKey={(row) => row.stats.slug} rows={rows} />
    </div>
  );
}

export function CategoryDetail({ slug }: { slug: string }) {
  const { can } = usePrototypeStore();
  const [channel, setChannel] = useState<ChannelFilter>("all");
  const [range, setRange] = useState(() => rangeFor("30"));
  const scale = scaleFor(range);
  const stats = CATEGORY_STATS.find((entry) => entry.slug === slug) ?? CATEGORY_STATS[0]!;
  const figures = view(stats, channel, scale);
  const name = categoryName(stats.slug);
  const points = stats.weekly.map((week) => {
    const value = channel === "all" ? week.online + week.inStore : channel === "online" ? week.online : week.inStore;
    return { weekStart: week.week, label: week.week, orders: 0, revenue: value * scale };
  });
  const onlineShare = (stats.online / stats.sales) * 100;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <Link className="text-sm font-medium text-muted hover:text-foreground" href="/prototype/reports/categories">← All categories</Link>
      <PageHeading
        eyebrow="Category report"
        title={name}
        description={`Sales and stock for ${name.toLowerCase()} for the dates you pick.`}
        action={<ExportButtons sheets="Summary, Products, Weekly trend, Stock" what={`the ${name} report`} />}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChannelTabs onChange={setChannel} value={channel} />
        <DateFilter onChange={setRange} value={range} />
      </div>
      <StatGrid>
        <StatCard label="Sales" trend={<Delta value={figures.change} />} value={formatNaira(figures.sales)} />
        <StatCard hint="Items sold" label="Units" value={String(figures.units)} />
        {can.seeCost ? (
          <>
            <StatCard hint="Sales minus cost price" label="Profit" value={formatNaira(figures.profit)} />
            <StatCard hint="Profit as a share of sales" label="Margin" value={`${figures.margin.toFixed(1)}%`} />
          </>
        ) : (
          <>
            <StatCard hint="Average per item sold" label="Average price" value={formatNaira(Math.round(figures.sales / Math.max(figures.units, 1)))} />
            <StatCard hint="Units on the shelf now" label="In stock" value={String(stats.stockUnits)} />
          </>
        )}
      </StatGrid>
      {!can.seeCost && <CostNote />}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <h2 className="mb-5 text-lg font-semibold">Sales by week</h2>
          <TrendChart points={points} summary={`Weekly ${name} sales.`} valueLabel={(value) => `NGN ${Math.round(value / 1000)}k`} />
        </Card>
        <Card className="grid content-start gap-4">
          <h2 className="text-lg font-semibold">Online vs in-store</h2>
          <div className="flex h-4 overflow-hidden rounded-full">
            <span className="bg-blue-500" style={{ width: `${onlineShare}%` }} />
            <span className="bg-brand-copper" style={{ width: `${100 - onlineShare}%` }} />
          </div>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between"><dt className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-blue-500" />Online</dt><dd className="tabular-nums">{formatNaira(Math.round(stats.online * scale))} · {onlineShare.toFixed(0)}%</dd></div>
            <div className="flex justify-between"><dt className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-brand-copper" />In-store</dt><dd className="tabular-nums">{formatNaira(Math.round(stats.inStore * scale))} · {(100 - onlineShare).toFixed(0)}%</dd></div>
          </dl>
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold">Stock right now</h3>
            <p className="mt-1 text-sm text-muted">{stats.stockUnits} units{can.seeCost ? ` · ${formatNaira(stats.stockValueAtCost)} at cost price` : ""}</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 2xl:grid-cols-2">
        <section className="grid content-start gap-3">
          <h2 className="text-lg font-semibold">Best sellers</h2>
          <DataTable
            caption="Best-selling items in this category"
            columns={[
              { id: "item", header: "Item", render: (row) => `${item(row.sku).product} · ${item(row.sku).variant}` },
              { id: "units", header: "Units", cellClass: "tabular-nums", render: (row) => Math.max(Math.round(row.units * scale), 1) },
              { id: "sales", header: "Sales", cellClass: "tabular-nums", render: (row) => formatNaira(Math.round(row.sales * scale)) },
              ...(can.seeCost
                ? [{ id: "margin", header: "Margin", hideBelow: "sm" as const, cellClass: "tabular-nums", render: (row: (typeof stats.top)[number]) => `${(((item(row.sku).price - item(row.sku).cost) / item(row.sku).price) * 100).toFixed(0)}%` }]
                : []),
            ]}
            rowKey={(row) => row.sku}
            rows={stats.top}
          />
        </section>
        <section className="grid content-start gap-3">
          <h2 className="text-lg font-semibold">Slow movers</h2>
          <DataTable
            caption="Items in stock that haven't sold recently"
            columns={[
              { id: "item", header: "Item", render: (row) => `${item(row.sku).product} · ${item(row.sku).variant}` },
              { id: "days", header: "Last sold", cellClass: "tabular-nums", render: (row) => `${row.daysSinceSale} days ago` },
              { id: "stock", header: "In stock", cellClass: "tabular-nums", render: (row) => row.stock },
              ...(can.seeCost
                ? [{ id: "tied", header: "Money tied up", hideBelow: "sm" as const, cellClass: "tabular-nums", render: (row: (typeof stats.slow)[number]) => formatNaira(row.stock * item(row.sku).cost) }]
                : []),
            ]}
            emptyState={<p className="p-4 text-sm text-muted">Everything in this category sold in the last week.</p>}
            rowKey={(row) => row.sku}
            rows={stats.slow}
          />
        </section>
      </div>
    </div>
  );
}
