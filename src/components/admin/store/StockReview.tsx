"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { fetchStockFlags, optionsText, resolveStockFlag, setSupplierBarcode, type StockFlag } from "@/services/storeSalesApi";
import { ScanModal } from "./ScanModal";
import { StockApprovals } from "./StockApprovals";
import { dateTimeOf } from "./StoreBits";

/** Items sold in the shop beyond the recorded stock, waiting for a shelf count. */
export function StockReview({ canAdjust, onChanged }: { canAdjust: boolean; onChanged: () => void }) {
  const toast = useToast();
  const [status, setStatus] = useState<"open" | "resolved">("open");
  const [flags, setFlags] = useState<StockFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recount, setRecount] = useState<StockFlag | null>(null);
  const [counted, setCounted] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setFlags(await fetchStockFlags(status));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Couldn't load the items to review.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!recount || counted === "") return;
    setSaving(true);
    try {
      const result = await resolveStockFlag(recount.id, Number(counted));
      toast(
        result.waitingApproval
          ? `${recount.productName}: ${counted} counted. Lowering the stock is sent to the Super Admin to approve.`
          : `${recount.productName} set to ${counted} on the shelf.`,
        { tone: result.waitingApproval ? "info" : "success", title: "Recount saved" },
      );
      setRecount(null);
      setCounted("");
      onChanged();
      await load();
    } catch (requestError) {
      toast(requestError instanceof Error ? requestError.message : "Couldn't save the count.", { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="grid gap-4">
      <StockApprovals onChanged={onChanged} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted">
          When the shop sells more than the system shows, the sale still goes through and the item lands here. Count
          what&apos;s really on the shelf and save it. More units are added at once; fewer wait for the Super Admin to approve.
        </p>
        <div className="inline-flex rounded-lg border border-border bg-white p-1" role="group">
          {(["open", "resolved"] as const).map((key) => (
            <button
              aria-pressed={status === key}
              className={`min-h-9 rounded-md px-3.5 text-sm font-medium ${status === key ? "bg-foreground text-white" : "text-muted hover:text-foreground"}`}
              key={key}
              onClick={() => setStatus(key)}
              type="button"
            >
              {key === "open" ? "To recount" : "Done"}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <div aria-busy className="h-32 animate-pulse rounded-lg bg-border/60" />
      ) : error ? (
        <EmptyState action={<Button onClick={() => void load()} variant="outline">Try again</Button>} description={error} title="Didn't load" />
      ) : flags.length === 0 ? (
        <EmptyState description={status === "open" ? "Every in-store sale matched the recorded stock." : "No recounts have been saved yet."} title="Nothing here" />
      ) : (
        flags.map((flag) => (
          <Card className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" key={flag.id}>
            <div className="grid gap-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {flag.productName}
                {Object.keys(flag.options).length > 0 && <span className="font-normal text-muted">{optionsText(flag.options)}</span>}
                {flag.resolved ? <Badge tone="success">Recounted</Badge> : <Badge tone="warning">To recount</Badge>}
              </p>
              <p className="text-sm text-muted">
                <Link className="font-semibold text-brand-copper" href={`/admin/orders/${flag.orderId}`}>{flag.orderNumber}</Link> by{" "}
                {flag.flaggedBy}, {dateTimeOf(flag.createdAt)}: sold <strong className="text-foreground">{flag.quantitySold}</strong> when the system
                showed <strong className="text-foreground">{Math.max(flag.availableBefore, 0)}</strong> available. SKU {flag.sku}.
              </p>
              {flag.resolved && (
                <p className="text-sm text-success">
                  Counted {flag.resolved.countedOnHand} on the shelf · {flag.resolved.by}, {dateTimeOf(flag.resolved.at)}
                </p>
              )}
            </div>
            {!flag.resolved && canAdjust && (
              <Button onClick={() => { setRecount(flag); setCounted(""); }} variant="outline">Recount</Button>
            )}
          </Card>
        ))
      )}

      <Modal
        description="Count every unit of this exact item (colour and size) in the shop, including any held for online orders."
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setRecount(null)} variant="outline">Cancel</Button>
            <Button disabled={counted === "" || saving} onClick={() => void save()} variant="secondary">
              {saving ? "Saving…" : "Save count"}
            </Button>
          </div>
        }
        onClose={() => setRecount(null)}
        open={Boolean(recount)}
        size="md"
        title={recount ? `Recount ${recount.productName}` : "Recount"}
      >
        <Input id="recount" label="How many are on the shelf now?" onChange={(event) => setCounted(event.target.value)} type="number" value={counted} />
      </Modal>
    </section>
  );
}

/** Links the barcode a supplier printed on an item to this exact variant. */
export function LinkBarcodeModal({
  item,
  onClose,
  onSaved,
}: {
  item: { variantId: string; productName: string; options: string; sku: string; supplierBarcode: string | null } | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [camera, setCamera] = useState(false);

  useEffect(() => {
    setCode("");
  }, [item]);

  async function save(barcode: string | null) {
    if (!item) return;
    setSaving(true);
    try {
      await setSupplierBarcode(item.variantId, barcode);
      toast(barcode ? `Barcode ${barcode} linked to ${item.productName}.` : "Supplier barcode removed.", { tone: "success", title: "Barcode" });
      onSaved();
      onClose();
    } catch (requestError) {
      toast(requestError instanceof Error ? requestError.message : "Couldn't save the barcode.", { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      description="Only for items that arrived with a barcode already printed on them. Our own SKU label always works."
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          {item?.supplierBarcode && (
            <Button className="mr-auto" disabled={saving} onClick={() => void save(null)} variant="outline">Remove link</Button>
          )}
          <Button onClick={onClose} variant="outline">Cancel</Button>
          <Button disabled={!code.trim() || saving} onClick={() => void save(code.trim())} variant="secondary">
            {saving ? "Saving…" : "Link barcode"}
          </Button>
        </div>
      }
      onClose={onClose}
      open={Boolean(item)}
      size="md"
      title={item ? `Supplier barcode · ${item.productName}` : "Supplier barcode"}
    >
      {item && (
        <div className="grid gap-4 text-sm">
          <p className="text-muted">
            The supplier&apos;s barcode is a number our system has never seen. Linking it once tells the system{" "}
            <strong className="text-foreground">“this number = {item.productName}{item.options ? `, ${item.options}` : ""}”</strong>. After
            that, scanning the supplier&apos;s tag works exactly like scanning our own label ({item.sku}).
          </p>
          <p className="rounded-md bg-surface px-3 py-2">
            {item.supplierBarcode ? `Linked now: ${item.supplierBarcode}. Saving a new one replaces it.` : "Not linked yet."}
          </p>
          <Button className="justify-self-start" onClick={() => setCamera(true)} type="button" variant="outline">Scan with the camera</Button>
          <ScanModal onClose={() => setCamera(false)} onDetected={setCode} open={camera} title="Scan the supplier's barcode" />
          <Input
            autoFocus
            id="supplier-barcode"
            label="Scan or type the barcode on the tag"
            maxLength={64}
            onChange={(event) => setCode(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && code.trim()) {
                event.preventDefault();
                void save(code.trim());
              }
            }}
            value={code}
          />
        </div>
      )}
    </Modal>
  );
}
