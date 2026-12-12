"use client";

// Dashboard, Super Admin only: today's sales, cost and profit (online and in
// the shop), worked out the same way as Finance.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { useAuth } from "@/context/auth-context";
import { naira } from "@/components/admin/store/StoreBits";
import { fetchFinanceSummary } from "@/services/financeApi";
import { lagosToday } from "@/services/storeSalesApi";

type Today = { sales: number; cost: number; discounts: number; fees: number; profit: number; unitsWithoutCost: number };

export function TodayProfit() {
  const { account } = useAuth();
  const allowed = Boolean(account?.permissions.includes("costs.view") && account.permissions.includes("finance.read"));
  const [today, setToday] = useState<Today | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!allowed) return;
    let active = true;
    const day = lagosToday();
    fetchFinanceSummary(day, day)
      .then((summary) => {
        if (!active || !summary.profit) return;
        const rows = summary.profit;
        const sales = rows.reduce((sum, row) => sum + row.salesWithCostKobo, 0);
        const cost = rows.reduce((sum, row) => sum + row.costKobo, 0);
        const discounts = rows.reduce((sum, row) => sum + row.discountKobo, 0);
        const fees = rows.reduce((sum, row) => sum + row.feesKobo, 0);
        setToday({
          sales,
          cost,
          discounts,
          fees,
          profit: sales - cost - discounts - fees,
          unitsWithoutCost: rows.reduce((sum, row) => sum + row.unitsWithoutCost, 0),
        });
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [allowed]);

  if (!allowed || failed) return null;
  if (!today) return <div aria-busy className="h-28 animate-pulse rounded-lg bg-border/60" />;

  const parts = [
    { label: "Sales of items with a cost", value: naira(today.sales) },
    { label: "Cost", value: `−${naira(today.cost)}` },
    ...(today.discounts ? [{ label: "Discounts", value: `−${naira(today.discounts)}` }] : []),
    ...(today.fees ? [{ label: "Paystack fees", value: `−${naira(today.fees)}` }] : []),
  ];

  return (
    <Card className="grid gap-3" id="today-profit">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">Today&apos;s profit</h2>
        <Link className="text-sm font-semibold text-brand-copper" href="/admin/finance#profit">
          Other dates in Finance →
        </Link>
      </div>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <p className={`text-3xl font-semibold tabular-nums ${today.profit < 0 ? "text-danger" : "text-foreground"}`}>{naira(today.profit)}</p>
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {parts.map((part) => (
            <div className="flex gap-1.5" key={part.label}>
              <dt className="text-muted">{part.label}</dt>
              <dd className="font-medium tabular-nums">{part.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="text-xs text-muted">
        Online and in the shop, for items with a cost price. Only you can see this.
        {today.unitsWithoutCost > 0 && (
          <>
            {" "}
            <Link className="font-semibold text-warning underline underline-offset-2" href="/admin/products/costs">
              {today.unitsWithoutCost} item{today.unitsWithoutCost === 1 ? "" : "s"} sold without a cost price
            </Link>{" "}
            {today.unitsWithoutCost === 1 ? "isn't" : "aren't"} counted.
          </>
        )}
      </p>
    </Card>
  );
}
