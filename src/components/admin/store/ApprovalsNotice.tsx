"use client";

// Dashboard: what is waiting for the Super Admin (stock reductions and
// tills that didn't balance), so nothing sits unnoticed.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { fetchStockRequests, fetchTillsToReview } from "@/services/storeSalesApi";

export function ApprovalsNotice() {
  const { account } = useAuth();
  const canApprove = account?.permissions.includes("store_controls.approve") ?? false;
  const [counts, setCounts] = useState<{ stock: number; tills: number } | null>(null);

  useEffect(() => {
    if (!canApprove) return;
    let active = true;
    Promise.all([fetchStockRequests("pending"), fetchTillsToReview()])
      .then(([requests, tills]) => active && setCounts({ stock: requests.length, tills: tills.length }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [canApprove]);

  if (!counts || (counts.stock === 0 && counts.tills === 0)) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm" role="status">
      <p className="font-semibold">Waiting for your approval:</p>
      {counts.stock > 0 && (
        <Link className="font-semibold text-brand-copper" href="/admin/inventory?tab=review">
          {counts.stock} stock reduction{counts.stock === 1 ? "" : "s"} →
        </Link>
      )}
      {counts.tills > 0 && (
        <Link className="font-semibold text-brand-copper" href="/admin/store/till#short-tills">
          {counts.tills} till{counts.tills === 1 ? "" : "s"} that didn&apos;t balance →
        </Link>
      )}
    </div>
  );
}
