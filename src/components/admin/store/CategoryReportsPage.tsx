"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DataTable, type TableColumn } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { TrendChart } from "@/components/admin/ui/TrendChart";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import {
  fetchCategoryDetail,
  fetchCategoryOverview,
  type CategoryDetail,
  type CategoryOverview,
  type Channel,
} from "@/services/salesReportsApi";
import { ChannelTabs, CostNote, DateFilter, Delta, ExportButtons, marginText, pctChange, rangeFor, type DateRange } from "./ReportBits";
import { naira } from "./StoreBits";

function useReport<T>(load: (range: DateRange, channel: Channel) => Promise<T>, key: string) {
  const [range, setRange] = useState(() => rangeFor("30"));
  const [channel, setChannel] = useState<Channel>("all");
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    load(range, channel)
      .then((next) => active && setData(next))
      .catch((requestError: unknown) => active && setError(requestError instanceof Error ? requestError.message : "Couldn't load the report."));
    return () => {
      active = false;
    };
    // `load` changes identity each render; `key` names what it loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, channel, retry, key]);

  return { range, setRange, channel, setChannel, data, error, retry: () => setRetry((current) => current + 1) };
}

function Filters({ range, setRange, channel, setChannel }: { range: DateRange; setRange: (range: DateRange) => void; channel: Channel; setChannel: (channel: Channel) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <ChannelTabs onChange={setChannel} value={channel} />
      <DateFilter onChange={setRange} value={range} />
    </div>
  );
}

export function CategoryReportsPage() {
  const report = useReport(fetchCategoryOverview, "overview");
  const rows: CategoryOverview["categories"] = report.data?.categories ?? [];
  const seeCosts = rows.some((row) => row.costs !== null);
  const totals = rows.reduce(
    (sum, row) => ({
      sales: sum.sales + row.salesKobo,
      previous: sum.previous + row.previousSalesKobo,
      units: sum.units + row.units,
      salesWithCost: sum.salesWithCost + (row.costs?.salesWithCostKobo ?? 0),
      profit: sum.profit + (row.costs?.profitKobo ?? 0),
      unitsWithoutCost: sum.unitsWithoutCost + (row.costs?.unitsWithoutCost ?? 0),
    }),
    { sales: 0, previous: 0, units: 0, salesWithCost: 0, profit: 0, unitsWithoutCost: 0 },
  );
  const growing = rows
    .filter((row) => row.salesKobo > 0 && row.previousSalesKobo > 0)
    .map((row) => ({ row, change: pctChange(row.salesKobo, row.previousSalesKobo) ?? 0 }))
    .sort((a, b) => b.change - a.change)[0];
  const top = Math.max(1, ...rows.map((row) => row.salesKobo));

  type Row = (typeof rows)[number];
  const columns: TableColumn<Row>[] = [
    {
      id: "name",
      header: "Category",
      render: (row) => (
        <Link className="font-semibold text-brand-copper hover:underline" href={`/admin/reports/categories/${row.categoryId}`}>
          {row.name}
        </Link>
      ),
    },
    { id: "sales", header: "Sales", cellClass: "tabular-nums", render: (row) => naira(row.salesKobo) },
    { id: "units", header: "Units", hideBelow: "sm", cellClass: "tabular-nums", render: (row) => row.units },
    { id: "split", header: "Online / in-store", hideBelow: "lg", cellClass: "tabular-nums", render: (row) => `${naira(row.onlineKobo)} / ${naira(row.inStoreKobo)}` },
    ...(seeCosts
      ? [
          { id: "profit", header: "Profit", hideBelow: "md" as const, cellClass: "tabular-nums", render: (row: Row) => (row.costs ? naira(row.costs.profitKobo) : "—") },
          {
            id: "margin",
            header: "Margin",
            hideBelow: "md" as const,
            cellClass: "tabular-nums",
            render: (row: Row) => (row.costs ? marginText(row.costs.salesWithCostKobo, row.costs.profitKobo) : "—"),
          },
        ]
      : []),
    {
      id: "change",
      header: "vs before",
      cellClass: "tabular-nums",
      render: (row) => {
        const change = pctChange(row.salesKobo, row.previousSalesKobo);
        if (change === null) return <span className="text-xs font-semibold text-success">New</span>;
        return (
          <span className={`font-semibold ${change >= 0 ? "text-success" : "text-danger"}`}>
            {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
          </span>
        );
      },
    },
  ];

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={<ExportButtons path="/admin/reports/categories/export" query={{ from: report.range.from, to: report.range.to, channel: report.channel }} />}
        description="How each category is selling for the dates you pick, compared with the same length of time just before. Open a category for its full report."
        eyebrow="Reports"
        title="Sales by category"
      />
      <Filters {...report} />
      {report.error ? (
        <EmptyState action={<Button onClick={report.retry} variant="outline">Try again</Button>} description={report.error} title="The report didn't load" />
      ) : !report.data ? (
        <div aria-busy className="h-64 animate-pulse rounded-lg bg-border/60" />
      ) : (
        <>
          <StatGrid>
            <StatCard label="Sales" trend={<Delta current={totals.sales} previous={totals.previous} />} value={naira(totals.sales)} />
            <StatCard hint="Items sold" label="Units" value={String(totals.units)} />
            {seeCosts ? (
              <StatCard
                hint={`${marginText(totals.salesWithCost, totals.profit)} margin${totals.unitsWithoutCost ? ` · ${totals.unitsWithoutCost} unit(s) without a cost price left out` : ""}`}
                label="Profit"
                value={naira(totals.profit)}
              />
            ) : (
              <StatCard hint="Average per item sold" label="Average price" value={naira(Math.round(totals.sales / Math.max(totals.units, 1)))} />
            )}
            <StatCard
              hint={growing ? `${growing.change >= 0 ? "+" : ""}${growing.change.toFixed(1)}% vs the period before` : "Needs sales in both periods"}
              label="Fastest growing"
              value={growing?.row.name ?? "—"}
            />
          </StatGrid>
          {!seeCosts && <CostNote />}
          <p className="text-xs text-muted">Sales are item prices before order discounts and delivery, for paid sales only.</p>

          {totals.sales > 0 && (
            <Card>
              <h2 className="mb-4 text-lg font-semibold">Share of sales</h2>
              <div className="grid gap-3">
                {rows
                  .filter((row) => row.salesKobo > 0)
                  .map((row) => (
                    <div className="grid grid-cols-[7rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm" key={row.categoryId}>
                      <span className="truncate">{row.name}</span>
                      <span className="h-3 overflow-hidden rounded-full bg-surface">
                        <span className="block h-full rounded-full bg-brand-copper/85" style={{ width: `${(row.salesKobo / top) * 100}%` }} />
                      </span>
                      <span className="text-right tabular-nums">{((row.salesKobo / totals.sales) * 100).toFixed(1)}%</span>
                    </div>
                  ))}
              </div>
            </Card>
          )}

          <DataTable caption="Category sales and change" columns={columns} rowKey={(row) => row.categoryId} rows={rows} />
        </>
      )}
    </div>
  );
}

function daysAgo(at: string | null): string {
  if (!at) return "Never sold";
  const days = Math.floor((Date.now() - Date.parse(at)) / 86_400_000);
  return days <= 0 ? "Today" : `${days} day${days === 1 ? "" : "s"} ago`;
}

export function CategoryReportDetail({ categoryId }: { categoryId: string }) {
  const report = useReport((range, channel) => fetchCategoryDetail(categoryId, range, channel), categoryId);
  const data: CategoryDetail | null = report.data;
  const figures = data?.figures;
  const costs = figures?.costs ?? null;
  const name = data?.category.name ?? "Category";
  const splitTotal = (figures?.onlineKobo ?? 0) + (figures?.inStoreKobo ?? 0);
  const onlineShare = splitTotal ? ((figures?.onlineKobo ?? 0) / splitTotal) * 100 : 0;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <Link className="text-sm font-medium text-muted hover:text-foreground" href="/admin/reports/categories">← All categories</Link>
      <PageHeading
        action={<ExportButtons path={`/admin/reports/categories/${categoryId}/export`} query={{ from: report.range.from, to: report.range.to, channel: report.channel }} />}
        description={`Sales and stock for ${name.toLowerCase()} for the dates you pick.`}
        eyebrow="Category report"
        title={name}
      />
      <Filters {...report} />
      {report.error ? (
        <EmptyState action={<Button onClick={report.retry} variant="outline">Try again</Button>} description={report.error} title="The report didn't load" />
      ) : !data || !figures ? (
        <div aria-busy className="h-64 animate-pulse rounded-lg bg-border/60" />
      ) : (
        <>
          <StatGrid>
            <StatCard label="Sales" trend={<Delta current={figures.salesKobo} previous={figures.previousSalesKobo} />} value={naira(figures.salesKobo)} />
            <StatCard hint="Items sold" label="Units" value={String(figures.units)} />
            {costs ? (
              <>
                <StatCard
                  hint={costs.unitsWithoutCost ? `${costs.unitsWithoutCost} unit(s) without a cost price left out` : "Sales minus cost price"}
                  label="Profit"
                  value={naira(costs.profitKobo)}
                />
                <StatCard hint="Profit as a share of sales" label="Margin" value={marginText(costs.salesWithCostKobo, costs.profitKobo)} />
              </>
            ) : (
              <>
                <StatCard hint="Average per item sold" label="Average price" value={naira(Math.round(figures.salesKobo / Math.max(figures.units, 1)))} />
                <StatCard hint="Units on the shelf now" label="In stock" value={String(data.stock.units)} />
              </>
            )}
          </StatGrid>
          {!costs && <CostNote />}

          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card>
              <h2 className="mb-5 text-lg font-semibold">Sales by week</h2>
              <TrendChart
                points={data.weekly.map((week) => ({
                  weekStart: week.weekStart,
                  label: new Date(`${week.weekStart}T12:00:00Z`).toLocaleDateString("en-NG", { day: "numeric", month: "short" }),
                  orders: week.units,
                  revenue: (week.onlineKobo + week.inStoreKobo) / 100,
                }))}
                summary={`Weekly ${name} sales.`}
                valueLabel={(value) => `NGN ${value >= 1000 ? `${Math.round(value / 1000)}k` : Math.round(value)}`}
              />
            </Card>
            <Card className="grid content-start gap-4">
              <h2 className="text-lg font-semibold">Online vs in-store</h2>
              {splitTotal === 0 ? (
                <p className="text-sm text-muted">No sales in these dates.</p>
              ) : (
                <>
                  <div className="flex h-4 overflow-hidden rounded-full bg-surface">
                    <span className="bg-blue-500" style={{ width: `${onlineShare}%` }} />
                    <span className="bg-brand-copper" style={{ width: `${100 - onlineShare}%` }} />
                  </div>
                  <dl className="grid gap-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-blue-500" />Online</dt>
                      <dd className="tabular-nums">{naira(figures.onlineKobo)} · {onlineShare.toFixed(0)}%</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-brand-copper" />In-store</dt>
                      <dd className="tabular-nums">{naira(figures.inStoreKobo)} · {(100 - onlineShare).toFixed(0)}%</dd>
                    </div>
                  </dl>
                </>
              )}
              <div className="border-t border-border pt-4">
                <h3 className="text-sm font-semibold">Stock right now</h3>
                <p className="mt-1 text-sm text-muted">
                  {data.stock.units} units
                  {data.stock.valueAtCostKobo !== null && ` · ${naira(data.stock.valueAtCostKobo)} at cost price`}
                  {data.stock.unitsWithoutCost ? ` (${data.stock.unitsWithoutCost} without a cost price)` : ""}
                </p>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 2xl:grid-cols-2">
            <section className="grid content-start gap-3">
              <h2 className="text-lg font-semibold">Best sellers</h2>
              <DataTable
                caption="Best-selling items in this category"
                columns={[
                  {
                    id: "item",
                    header: "Item",
                    render: (row) => (
                      <Link className="hover:underline" href={`/admin/products/${row.productId}`}>
                        <span className="font-medium">{row.productName}</span>
                        {row.options && <span className="text-muted"> · {row.options}</span>}
                      </Link>
                    ),
                  },
                  { id: "units", header: "Units", cellClass: "tabular-nums", render: (row) => row.units },
                  { id: "sales", header: "Sales", cellClass: "tabular-nums", render: (row) => naira(row.salesKobo) },
                  ...(costs
                    ? [
                        {
                          id: "margin",
                          header: "Margin",
                          hideBelow: "sm" as const,
                          cellClass: "tabular-nums",
                          render: (row: CategoryDetail["topItems"][number]) =>
                            row.costs && row.costs.salesWithCostKobo > 0 ? marginText(row.costs.salesWithCostKobo, row.costs.salesWithCostKobo - row.costs.costKobo) : "No cost",
                        },
                      ]
                    : []),
                ]}
                emptyState={<p className="p-4 text-sm text-muted">Nothing sold in these dates.</p>}
                rowKey={(row) => row.variantId}
                rows={data.topItems}
              />
            </section>
            <section className="grid content-start gap-3">
              <h2 className="text-lg font-semibold">Slow movers</h2>
              <DataTable
                caption="Items in stock that haven't sold for two weeks"
                columns={[
                  {
                    id: "item",
                    header: "Item",
                    render: (row) => (
                      <Link className="hover:underline" href={`/admin/products/${row.productId}`}>
                        <span className="font-medium">{row.productName}</span>
                        {row.options && <span className="text-muted"> · {row.options}</span>}
                      </Link>
                    ),
                  },
                  { id: "last", header: "Last sold", render: (row) => daysAgo(row.lastSoldAt) },
                  { id: "stock", header: "In stock", cellClass: "tabular-nums", render: (row) => row.available },
                  ...(costs
                    ? [
                        {
                          id: "tied",
                          header: "Money tied up",
                          hideBelow: "sm" as const,
                          cellClass: "tabular-nums",
                          render: (row: CategoryDetail["slowMovers"][number]) => (row.unitCostKobo !== null ? naira(row.unitCostKobo * row.available) : "No cost"),
                        },
                      ]
                    : []),
                ]}
                emptyState={<p className="p-4 text-sm text-muted">Everything in stock sold within the last two weeks.</p>}
                rowKey={(row) => row.variantId}
                rows={data.slowMovers}
              />
            </section>
          </div>
        </>
      )}
    </div>
  );
}
