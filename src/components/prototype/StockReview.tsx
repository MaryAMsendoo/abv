"use client";

import { useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { item, STOCK_FLAGS } from "./data";

type Flag = (typeof STOCK_FLAGS)[number] & { resolution?: string };

export function StockReview() {
  const toast = useToast();
  const [flags, setFlags] = useState<Flag[]>(STOCK_FLAGS);
  const [recount, setRecount] = useState<Flag | null>(null);
  const [shelf, setShelf] = useState("");
  const open = flags.filter((flag) => flag.status === "to_review");

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Stock"
        title="Stock to review"
        description="In-store sales that went through while the system showed too little stock. Count what's on the shelf and confirm the right number; the stock count is corrected and logged."
      />
      <p className="text-sm font-medium">{open.length} to review</p>
      <div className="grid gap-4">
        {flags.map((flag) => {
          const entry = item(flag.sku);
          return (
            <Card className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" key={flag.id}>
              <div className="grid gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{entry.product} · {entry.variant}</h2>
                  {flag.status === "to_review" ? <Badge tone="warning">To review</Badge> : <Badge tone="success">Resolved</Badge>}
                </div>
                <p className="text-sm text-muted">
                  Sale {flag.sale} by {flag.by} on {new Date(flag.at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}: sold{" "}
                  <strong className="text-foreground">{flag.sold}</strong> when the system showed <strong className="text-foreground">{flag.systemHad}</strong>.
                </p>
                {flag.resolution && <p className="text-sm text-success">{flag.resolution}</p>}
              </div>
              {flag.status === "to_review" && (
                <Button onClick={() => setRecount(flag)} variant="outline">Recount</Button>
              )}
            </Card>
          );
        })}
      </div>
      <Modal
        description="How many are on the shelf right now, after this sale?"
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setRecount(null)} variant="outline">Cancel</Button>
            <Button
              disabled={shelf === ""}
              onClick={() => {
                setFlags((current) => current.map((flag) => (flag.id === recount?.id ? { ...flag, status: "resolved" as const, resolution: `Recounted: ${shelf} on the shelf` } : flag)));
                toast(`Stock for ${recount ? item(recount.sku).product : "item"} set to ${shelf}. The change is in the stock history.`, { tone: "success", title: "Stock corrected" });
                setRecount(null);
                setShelf("");
              }}
              variant="secondary"
            >
              Save count
            </Button>
          </div>
        }
        onClose={() => setRecount(null)}
        open={Boolean(recount)}
        size="md"
        title={recount ? `Recount ${item(recount.sku).product}` : "Recount"}
      >
        <Input id="shelf" label="Units on the shelf" onChange={(event) => setShelf(event.target.value)} type="number" value={shelf} />
      </Modal>
    </div>
  );
}
