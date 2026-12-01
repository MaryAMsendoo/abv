"use client";

import Link from "next/link";
import { useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { TrendChart } from "@/components/admin/ui/TrendChart";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";
import { formatNaira } from "@/lib/currency";
import { CATEGORY_STATS, categoryName, item, pctChange, type CategoryStats } from "./data";
import { ChannelTabs, Delta, ExportButtons, type ChannelFilter } from "./bits";

/** Figures for one category, narrowed to a channel. Cost is shared out by sales. */
function view(stats: CategoryStats, channel: ChannelFilter) {
  const sales = channel === "all" ? stats.sales : channel === "online" ? stats.online : stats.inStore;
  const share = stats.sales ? sales / stats.sales : 0;
  const cost = Math.round(stats.cost * share);
  const previous = Math.round(stats.previousSales * share);
  const profit = sales - cost;
  return {
    sales,
    previous,
    units: Math.round(stats.units * share),
    profit,
    margin: sales ? (profit / sales) * 100 : 0,
    change: pctChange(sales, previous),
  };
}

const PERIOD = "Last 30 days · 2 Nov – 1 Dec 2026";

export function CategoryOverview() {
  const [channel, setChannel] = useState<ChannelFilter>("all");
  const rows = CATEGORY_STATS.map((stats) => ({ stats, ...view(stats, channel) })).sort((a, b) => b.sales - a.sales);
  const totals = rows.reduce(
    (sum, row) => ({ sales: sum.sales + row.sales, profit: sum.profit + row.profit, previous: sum.previous + row.previous, units: sum.units + row.units }),
    { sales: 0, profit: 0, previous: 0, units: 0 },
  );
  const best = [...rows].sort((a, b) => b.change - a.change)[0]!;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Reports"
        title="Sales by category"
        description="How each category is selling, what it earns after cost, and how that compares with the previous 30 days. Open a category for its full report."
        action={<ExportButtons sheets="Categories, Products, Weekly trend" what="the category report" />}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChannelTabs onChange={setChannel} value={channel} />
        <p className="text-sm text-muted">{PERIOD}</p>
      </div>
      <StatGrid>
        <StatCard label="Sales" trend={<Delta value={pctChange(totals.sales, totals.previous)} />} value={formatNaira(totals.sales)} />
        <StatCard hint="Sales minus cost price" label="Profit" value={formatNaira(totals.profit)} />
        <StatCard hint="Profit as a share of sales" label="Margin" value={`${((totals.profit / totals.sales) * 100).toFixed(1)}%`} />
        <StatCard hint={`${best.change >= 0 ? "+" : ""}${best.change.toFixed(1)}% vs previous 30 days`} label="Fastest growing" value={categoryName(best.stats.slug)} />
      </StatGrid>

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Share of sales</h2>
        <div className="grid gap-3">
          {rows.map((row) => (
            <div className="grid grid-cols-[7rem_minmax(0,1fr)_6.5rem] items-center gap-3 text-sm" key={row.stats.slug}>
              <span className="truncate">{categoryName(row.stats.slug)}</span>
              <span className="h-3 overflow-hidden rounded-full bg-surface">
                <span className="block h-full rounded-full bg-brand-copper/85" style={{ width: `${(row.sales / rows[0]!.sales) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">{((row.sales / totals.sales) * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </Card>

      <DataTable
        caption="Category sales, profit and change"
        columns={[
          {
            id: "name",
            header: "Category",
            render: (row) => (
              <Link className="font-semibold text-brand-copper hover:underline" href={`/prototype/reports/categories/${row.stats.slug}`}>
                {categoryName(row.stats.slug)}
              </Link>
            ),
          },
          { id: "sales", header: "Sales", cellClass: "tabular-nums", render: (row) => formatNaira(row.sales) },
          { id: "units", header: "Units", hideBelow: "sm", cellClass: "tabular-nums", render: (row) => row.units },
          { id: "profit", header: "Profit", hideBelow: "md", cellClass: "tabular-nums", render: (row) => formatNaira(row.profit) },
          { id: "margin", header: "Margin", hideBelow: "md", cellClass: "tabular-nums", render: (row) => `${row.margin.toFixed(1)}%` },
          {
            id: "change",
            header: "vs previous",
            cellClass: "tabular-nums",
            render: (row) => (
              <span className={`font-semibold ${row.change >= 0 ? "text-success" : "text-danger"}`}>
                {row.change >= 0 ? "▲" : "▼"} {Math.abs(row.change).toFixed(1)}%
              </span>
            ),
          },
        ]}
        rowKey={(row) => row.stats.slug}
        rows={rows}
      />
    </div>
  );
}

export function CategoryDetail({ slug }: { slug: string }) {
  const [channel, setChannel] = useState<ChannelFilter>("all");
  const stats = CATEGORY_STATS.find((entry) => entry.slug === slug) ?? CATEGORY_STATS[0]!;
  const figures = view(stats, channel);
  const name = categoryName(stats.slug);
  const points = stats.weekly.map((week) => {
    const value = channel === "all" ? week.online + week.inStore : channel === "online" ? week.online : week.inStore;
    return { weekStart: week.week, label: week.week, orders: 0, revenue: value };
  });
  const onlineShare = (stats.online / stats.sales) * 100;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <Link className="text-sm font-medium text-muted hover:text-foreground" href="/prototype/reports/categories">← All categories</Link>
      <PageHeading
        eyebrow="Category report"
        title={name}
        description={`Sales, profit and stock for ${name.toLowerCase()} over the last 30 days.`}
        action={<ExportButtons sheets="Summary, Products, Weekly trend, Stock" what={`the ${name} report`} />}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChannelTabs onChange={setChannel} value={channel} />
        <p className="text-sm text-muted">{PERIOD}</p>
      </div>
      <StatGrid>
        <StatCard label="Sales" trend={<Delta value={figures.change} />} value={formatNaira(figures.sales)} />
        <StatCard hint="Items sold" label="Units" value={String(figures.units)} />
        <StatCard hint="Sales minus cost price" label="Profit" value={formatNaira(figures.profit)} />
        <StatCard hint="Profit as a share of sales" label="Margin" value={`${figures.margin.toFixed(1)}%`} />
      </StatGrid>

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
            <div className="flex justify-between"><dt className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-blue-500" />Online</dt><dd className="tabular-nums">{formatNaira(stats.online)} · {onlineShare.toFixed(0)}%</dd></div>
            <div className="flex justify-between"><dt className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-brand-copper" />In-store</dt><dd className="tabular-nums">{formatNaira(stats.inStore)} · {(100 - onlineShare).toFixed(0)}%</dd></div>
          </dl>
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold">Stock right now</h3>
            <p className="mt-1 text-sm text-muted">{stats.stockUnits} units · {formatNaira(stats.stockValueAtCost)} at cost price</p>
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
              { id: "units", header: "Units", cellClass: "tabular-nums", render: (row) => row.units },
              { id: "sales", header: "Sales", cellClass: "tabular-nums", render: (row) => formatNaira(row.sales) },
              { id: "margin", header: "Margin", hideBelow: "sm", cellClass: "tabular-nums", render: (row) => `${(((item(row.sku).price - item(row.sku).cost) / item(row.sku).price) * 100).toFixed(0)}%` },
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
              { id: "tied", header: "Money tied up", hideBelow: "sm", cellClass: "tabular-nums", render: (row) => formatNaira(row.stock * item(row.sku).cost) },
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
