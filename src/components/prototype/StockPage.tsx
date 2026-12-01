"use client";

import { useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Modal } from "@/components/admin/ui/Modal";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { findItem, type Item } from "./data";
import { ItemLabel, ScanModal } from "./bits";
import { usePrototypeStore } from "./store";

const LOW_AT = 2;

function level(stock: number) {
  if (stock === 0) return <Badge tone="danger">Sold out</Badge>;
  if (stock <= LOW_AT) return <Badge tone="warning">Low</Badge>;
  return <Badge tone="success">Healthy</Badge>;
}

export function StockPage() {
  const toast = useToast();
  const { items, flags, movements, receive, resolveFlag, linkBarcode } = usePrototypeStore();
  const [tab, setTab] = useState<"all" | "review">("all");
  const [receiving, setReceiving] = useState(false);
  const [received, setReceived] = useState<Record<string, number>>({});
  const [labelsFor, setLabelsFor] = useState<Item | null>(null);
  const [labelCount, setLabelCount] = useState("1");
  const [linking, setLinking] = useState<Item | null>(null);
  const [historyFor, setHistoryFor] = useState<string | null>(null);
  const [recount, setRecount] = useState<string | null>(null);
  const [shelf, setShelf] = useState("");
  const toReview = flags.filter((flag) => flag.status === "to_review");

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Products"
        title="Stock"
        description="Your existing Stock page, with the new parts: in-store sales show in each item's history, a tab for counts to check, receiving stock by scanning, and printing labels."
        action={
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setReceiving(true)} variant="secondary">Receive stock (scan)</Button>
          </div>
        }
      />

      <StatGrid>
        <StatCard hint="On hand minus order reservations." label="Units available" value={String(items.reduce((sum, entry) => sum + entry.stock, 0))} />
        <StatCard hint="Held by current online orders." label="Held for orders" value="3" />
        <StatCard hint="At or below their reorder point." label="Items running low" value={String(items.filter((entry) => entry.stock > 0 && entry.stock <= LOW_AT).length)} />
        <StatCard hint="Hidden from shop lists while at zero." label="Items sold out" value={String(items.filter((entry) => entry.stock === 0).length)} />
      </StatGrid>

      <div className="inline-flex w-fit rounded-lg border border-border bg-white p-1" role="tablist">
        {(["all", "review"] as const).map((key) => (
          <button
            aria-selected={tab === key}
            className={`min-h-9 rounded-md px-4 text-sm font-medium ${tab === key ? "bg-foreground text-white" : "text-muted hover:text-foreground"}`}
            key={key}
            onClick={() => setTab(key)}
            role="tab"
            type="button"
          >
            {key === "all" ? "All items" : `To review (${toReview.length})`}
          </button>
        ))}
      </div>

      {tab === "all" ? (
        <DataTable
          caption="Stock for each item"
          columns={[
            {
              id: "item",
              header: "Item",
              render: (entry) => (
                <div className="min-w-0">
                  <p className="font-semibold">{entry.product}</p>
                  <p className="text-xs text-muted">{entry.sku}</p>
                  <p className="text-xs text-muted">{entry.variant}</p>
                  {entry.supplierBarcode && <p className="text-xs text-muted">Supplier barcode: {entry.supplierBarcode}</p>}
                </div>
              ),
            },
            { id: "stock", header: "Available", cellClass: "font-semibold tabular-nums", render: (entry) => entry.stock },
            { id: "low", header: "Low at", hideBelow: "md", cellClass: "tabular-nums", render: () => LOW_AT },
            { id: "level", header: "Stock level", render: (entry) => level(entry.stock) },
            {
              id: "actions",
              header: "",
              render: (entry) => (
                <div className="flex flex-wrap gap-2">
                  <Button className="min-h-9 px-3 py-1 text-xs" onClick={() => { setLabelsFor(entry); setLabelCount(String(Math.max(entry.stock, 1))); }} variant="outline">Labels</Button>
                  <Button className="min-h-9 px-3 py-1 text-xs" onClick={() => setLinking(entry)} variant="outline">{entry.supplierBarcode ? "Barcode ✓" : "Link barcode"}</Button>
                  <Button className="min-h-9 px-3 py-1 text-xs" onClick={() => setHistoryFor(historyFor === entry.sku ? null : entry.sku)} variant="outline">{historyFor === entry.sku ? "Hide" : "History"}</Button>
                </div>
              ),
            },
          ]}
          rowKey={(entry) => entry.sku}
          rows={items}
        />
      ) : (
        <div className="grid gap-4">
          <p className="text-sm text-muted">In-store sales that went through while the system showed too little stock. Count what&apos;s on the shelf and save the right number; the change is logged in the item&apos;s history.</p>
          {flags.map((flag) => {
            const entry = findItem(items, flag.sku);
            return (
              <Card className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" key={flag.id}>
                <div className="grid gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{entry.product} · {entry.variant}</h2>
                    {flag.status === "to_review" ? <Badge tone="warning">To review</Badge> : <Badge tone="success">Resolved</Badge>}
                  </div>
                  <p className="text-sm text-muted">
                    Sale {flag.sale} by {flag.by}: sold <strong className="text-foreground">{flag.sold}</strong> when the system showed <strong className="text-foreground">{flag.systemHad}</strong>.
                  </p>
                  {flag.resolution && <p className="text-sm text-success">{flag.resolution}</p>}
                </div>
                {flag.status === "to_review" && <Button onClick={() => setRecount(flag.id)} variant="outline">Recount</Button>}
              </Card>
            );
          })}
        </div>
      )}

      {historyFor && (
        <Card className="grid gap-3">
          <h2 className="text-lg font-semibold">Stock history · {findItem(items, historyFor).product} ({findItem(items, historyFor).variant})</h2>
          <DataTable
            caption="Stock history"
            columns={[
              { id: "at", header: "Date", render: (row) => new Date(row.at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }) },
              { id: "type", header: "Type", render: (row) => row.type },
              { id: "change", header: "Change in stock", cellClass: "tabular-nums", render: (row) => (row.change > 0 ? `+${row.change}` : String(row.change)) },
              { id: "by", header: "Changed by", render: (row) => row.by },
              { id: "note", header: "Reason", render: (row) => row.note },
            ]}
            emptyState={<p className="p-4 text-sm text-muted">Record a sale or receive stock for this item to see it here.</p>}
            rowKey={(row) => row.id}
            rows={[
              ...movements.filter((row) => row.sku === historyFor),
              { id: "seed", sku: historyFor, at: "2026-11-20T09:00:00", type: "Stock added", change: 10, by: "Grace Eze", note: "New delivery from supplier" },
            ]}
          />
        </Card>
      )}

      {/* Receive stock by scanning: each scan adds one unit. */}
      <ScanModal
        hint="Scan each item as you unpack the delivery; every scan adds 1 to stock. Items with a linked supplier barcode can be scanned straight from their tag."
        items={items}
        onClose={() => {
          setReceiving(false);
          const total = Object.values(received).reduce((sum, units) => sum + units, 0);
          if (total) toast(`${total} unit(s) added to stock across ${Object.keys(received).length} item(s).`, { tone: "success", title: "Stock received" });
          setReceived({});
        }}
        onFound={(sku) => {
          receive(sku, 1);
          setReceived((current) => ({ ...current, [sku]: (current[sku] ?? 0) + 1 }));
          const entry = findItem(items, sku);
          toast(`+1 ${entry.product} (${entry.variant}). Now ${entry.stock + 1}.`, { tone: "success", title: "Received" });
        }}
        open={receiving}
        title="Receive stock"
      />

      <Modal
        description="Print and stick one on each unit (or on its shelf). Scanning the label finds this exact colour and size."
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setLabelsFor(null)} variant="outline">Close</Button>
            <Button onClick={() => { toast(`Sends ${labelCount} label(s) to the label printer (or a PDF sheet for a normal printer).`, { tone: "info", title: "Print labels" }); setLabelsFor(null); }} variant="secondary">Print {labelCount} label(s)</Button>
          </div>
        }
        onClose={() => setLabelsFor(null)}
        open={Boolean(labelsFor)}
        size="md"
        title="Print labels"
      >
        {labelsFor && (
          <div className="grid justify-items-center gap-4">
            <ItemLabel entry={labelsFor} />
            <div className="w-full max-w-40">
              <Input id="label-count" label="How many?" onChange={(event) => setLabelCount(event.target.value)} type="number" value={labelCount} />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        description="Only for items that arrived with a barcode already printed on them."
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setLinking(null)} variant="outline">Cancel</Button>
            <Button
              onClick={() => {
                if (!linking) return;
                const code = `600${Math.floor(1e9 + Math.random() * 9e9)}`;
                linkBarcode(linking.sku, code);
                toast(`Supplier barcode ${code} linked to ${linking.product} (${linking.variant}).`, { tone: "success", title: "Barcode linked" });
                setLinking(null);
              }}
              variant="secondary"
            >
              Simulate scanning the tag
            </Button>
          </div>
        }
        onClose={() => setLinking(null)}
        open={Boolean(linking)}
        size="md"
        title={linking ? `Link supplier barcode · ${linking.product} (${linking.variant})` : "Link barcode"}
      >
        {linking && (
          <div className="grid gap-4 text-sm">
            <p className="text-muted">
              The supplier&apos;s barcode is just a number our system has never seen. Linking tells the system once: <strong className="text-foreground">“this number = {linking.product}, {linking.variant}”</strong>. After that, scanning the supplier&apos;s tag works exactly like scanning our own label.
            </p>
            <ol className="grid gap-2">
              <li className="flex gap-3 rounded-md bg-surface px-3 py-2"><span className="font-bold text-brand-copper">1</span>Pick up one unit of <strong>{linking.product} · {linking.variant}</strong> (you chose it from this row).</li>
              <li className="flex gap-3 rounded-md bg-surface px-3 py-2"><span className="font-bold text-brand-copper">2</span>Scan the barcode already printed on its tag or box.</li>
              <li className="flex gap-3 rounded-md bg-surface px-3 py-2"><span className="font-bold text-brand-copper">3</span>Done. Every other unit with the same tag now scans as this item. Do this once per colour and size.</li>
            </ol>
            <p className="text-xs text-muted">
              {linking.supplierBarcode ? `Linked now: ${linking.supplierBarcode}. Scanning a different tag replaces it.` : "Not linked yet. You can skip this: our printed label always works."}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        description="How many are on the shelf right now, after the sale?"
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setRecount(null)} variant="outline">Cancel</Button>
            <Button
              disabled={shelf === ""}
              onClick={() => {
                if (recount) resolveFlag(recount, Number(shelf));
                toast(`Stock set to ${shelf}. The change is in the item's history.`, { tone: "success", title: "Stock corrected" });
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
        title="Recount"
      >
        <Input id="shelf" label="Units on the shelf" onChange={(event) => setShelf(event.target.value)} type="number" value={shelf} />
      </Modal>
    </div>
  );
}
