"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { naira } from "@/components/admin/store/StoreBits";
import { fetchMySummary, type StaffSummary } from "@/services/staffProfileApi";

function day(value: string): string {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/**
 * On the dashboard: the signed-in person's own till shortages from the last
 * 30 days, and a reminder if they left a till open on an earlier day.
 */
export function MyTillNotice() {
  const [summary, setSummary] = useState<StaffSummary | null>(null);

  useEffect(() => {
    let active = true;
    fetchMySummary()
      .then((next) => active && setSummary(next))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  if (!summary) return null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
  const staleTill = summary.openTill && summary.openTill.businessDay < today ? summary.openTill : null;
  if (summary.shortages.length === 0 && !staleTill) return null;

  return (
    <section aria-label="Your till" className="grid gap-2 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3">
      {summary.shortages.length > 0 && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold text-danger">
              Your till was short {summary.shortages.length === 1 ? "once" : `${summary.shortages.length} times`} in the last 30 days:{" "}
              {naira(-summary.last30Days.shortKobo)} in total.
            </p>
            <ul className="mt-1 grid gap-0.5 text-muted">
              {summary.shortages.slice(0, 3).map((shortage) => (
                <li key={shortage.businessDay + shortage.shortKobo}>
                  {day(shortage.businessDay)}: short {naira(-shortage.shortKobo)}
                  {shortage.note ? ` · “${shortage.note}”` : ""}
                </li>
              ))}
            </ul>
          </div>
          <Link className="text-sm font-semibold text-brand-copper" href="/admin/profile#my-tills">
            See my tills →
          </Link>
        </div>
      )}
      {staleTill && (
        <p className="text-sm">
          <strong>Your till from {day(staleTill.businessDay)} is still open.</strong>{" "}
          <Link className="font-semibold text-brand-copper" href="/admin/store/till">Close it</Link> before selling today.
        </p>
      )}
    </section>
  );
}
