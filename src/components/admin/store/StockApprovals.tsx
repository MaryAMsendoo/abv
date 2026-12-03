"use client";

// Stock reductions waiting for the Super Admin (backend migration 040).
// Anyone other than the Super Admin who lowers stock (a correction, the
// product's colours and sizes, a recount or a shelf count) sends a request
// here; stock only goes down once it's approved.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import { decideStockRequest, fetchStockRequests, optionsText, type StockRequest } from "@/services/storeSalesApi";
import { dateTimeOf } from "./StoreBits";

const SOURCE: Record<StockRequest["source"], string> = {
  correction: "Stock correction",
  product: "Product colours and sizes",
  recount: "Recount after a sale",
  count: "Stock count",
};

export function StockApprovals({ onChanged }: { onChanged?: () => void }) {
  const toast = useToast();
  const { account } = useAuth();
  const canApprove = account?.permissions.includes("store_controls.approve") ?? false;
  const [requests, setRequests] = useState<StockRequest[] | null>(null);
  const [showDecided, setShowDecided] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRequests(await fetchStockRequests(showDecided ? "all" : "pending"));
    } catch {
      setRequests([]);
    }
  }, [showDecided]);
  useEffect(() => {
    void load();
  }, [load]);

  async function decide(request: StockRequest, approve: boolean) {
    setSaving(request.id);
    try {
      const result = await decideStockRequest(request.id, approve, notes[request.id] ?? "");
      toast(
        approve ? `${request.productName}: stock is now ${result.onHandNow}.` : `${request.productName}: stock stays as it was.`,
        { tone: approve ? "success" : "info", title: approve ? "Reduction approved" : "Reduction rejected" },
      );
      await load();
      onChanged?.();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Couldn't save the decision.", { tone: "error" });
    } finally {
      setSaving(null);
    }
  }

  if (!requests) return null;
  const pending = requests.filter((request) => request.status === "pending");
  if (requests.length === 0 && !showDecided) {
    return null;
  }

  return (
    <Card className="grid gap-4 border-warning/40" id="stock-approvals">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            {canApprove ? "Stock reductions to approve" : "Your stock reductions waiting for approval"} ({pending.length})
          </h2>
          <p className="text-sm text-muted">
            {canApprove
              ? "Stock only goes down once you approve. If units are really missing, ask what happened first."
              : "The Super Admin approves every reduction before the stock changes."}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input checked={showDecided} onChange={(event) => setShowDecided(event.target.checked)} type="checkbox" />
          Show decided
        </label>
      </div>
      {requests.length === 0 && <p className="text-sm text-muted">Nothing here.</p>}
      {requests.map((request) => (
        <div className="grid gap-3 border-t border-border pt-3 md:grid-cols-[1fr_20rem] md:items-start" key={request.id}>
          <div className="grid gap-1 text-sm">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {request.productName}
              {Object.keys(request.options).length > 0 && <span className="font-normal text-muted">{optionsText(request.options)}</span>}
              {request.status === "pending" ? (
                <Badge tone="warning">Waiting</Badge>
              ) : request.status === "approved" ? (
                <Badge tone="success">Approved</Badge>
              ) : (
                <Badge tone="neutral">Rejected</Badge>
              )}
            </p>
            <p>
              <span className="font-semibold text-danger">{request.delta} unit{request.delta === -1 ? "" : "s"}</span> · was {request.onHandBefore}, now{" "}
              {request.onHandNow} in the system · {SOURCE[request.source]}
            </p>
            <p className="text-muted">
              {request.requestedBy}, {dateTimeOf(request.requestedAt)}: {request.reason}
            </p>
            {request.decidedAt && (
              <p className="text-xs text-muted">
                {request.status === "approved" ? "Approved" : "Rejected"} by {request.decidedBy}, {dateTimeOf(request.decidedAt)}
                {request.decisionNote ? `: ${request.decisionNote}` : ""}
              </p>
            )}
          </div>
          {canApprove && request.status === "pending" && (
            <div className="grid gap-2">
              <input
                aria-label={`Note on ${request.productName}`}
                className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
                maxLength={500}
                onChange={(event) => setNotes((current) => ({ ...current, [request.id]: event.target.value }))}
                placeholder="Your note (optional)"
                value={notes[request.id] ?? ""}
              />
              <div className="flex gap-2">
                <Button className="flex-1" disabled={saving === request.id} onClick={() => void decide(request, true)} variant="secondary">
                  Approve
                </Button>
                <Button className="flex-1" disabled={saving === request.id} onClick={() => void decide(request, false)} variant="outline">
                  Reject
                </Button>
              </div>
            </div>
          )}
        </div>
      ))}
      {!canApprove && (
        <p className="text-xs text-muted">
          See every item&apos;s movement on the <Link className="font-semibold text-brand-copper" href="/admin/store/till#stock-check">stock check</Link>.
        </p>
      )}
    </Card>
  );
}
