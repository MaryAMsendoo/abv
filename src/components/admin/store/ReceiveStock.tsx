"use client";

import { useState } from "react";
import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import { Modal } from "@/components/admin/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { NumberInput } from "@/components/ui/NumberInput";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import { fetchProductCosts, findItemByCode, nairaToKobo, optionsText, receiveStock, type SellableItem } from "@/services/storeSalesApi";
import { ScanModal } from "./ScanModal";
import { naira } from "./StoreBits";

/** `cost` is what one item of this delivery cost (Super Admin; empty: unchanged). */
type Line = { item: SellableItem; quantity: number; cost: string; currentCostKobo?: number | null };

/**
 * Receiving a delivery: scan (camera or USB scanner) or type each item's
 * code; every scan adds one. Saving adds the units to stock with a note.
 */
export function ReceiveStockModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const { account } = useAuth();
  // Cost prices are the Super Admin's only (costs.view).
  const canSeeCosts = account?.permissions.includes("costs.view") ?? false;
  const [lines, setLines] = useState<Line[]>([]);
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [camera, setCamera] = useState(false);
  const [saving, setSaving] = useState(false);
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);

  async function addCode(raw: string) {
    const value = raw.trim();
    if (!value) return;
    try {
      const item = await findItemByCode(value);
      const isNew = !lines.some((line) => line.item.variantId === item.variantId);
      setLines((current) => {
        const existing = current.find((line) => line.item.variantId === item.variantId);
        if (existing) return current.map((line) => (line === existing ? { ...line, quantity: line.quantity + 1 } : line));
        return [{ item, quantity: 1, cost: "" }, ...current];
      });
      // Show what the item costs now, next to the box for this delivery's cost.
      if (isNew && canSeeCosts) {
        fetchProductCosts(item.productId)
          .then((costs) => {
            const variant = costs.variants.find((entry) => entry.variantId === item.variantId);
            const currentCostKobo = variant?.costOverrideKobo ?? costs.costPriceKobo;
            setLines((current) => current.map((line) => (line.item.variantId === item.variantId ? { ...line, currentCostKobo } : line)));
          })
          .catch(() => undefined);
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : "No item has that code.", { tone: "error", title: value });
    }
  }

  function setQuantity(variantId: string, quantity: number) {
    setLines((current) =>
      quantity <= 0
        ? current.filter((line) => line.item.variantId !== variantId)
        : current.map((line) => (line.item.variantId === variantId ? { ...line, quantity: Math.min(quantity, 9999) } : line)),
    );
  }

  function setCost(variantId: string, cost: string) {
    setLines((current) => current.map((line) => (line.item.variantId === variantId ? { ...line, cost } : line)));
  }

  const badCost = lines.some((line) => line.cost.trim() !== "" && nairaToKobo(line.cost) === null);

  async function close() {
    if (
      lines.length > 0 &&
      !(await confirm({
        title: "Close without saving?",
        description: "The items you scanned won't be added to stock.",
        confirmLabel: "Close",
        cancelLabel: "Keep scanning",
      }))
    ) {
      return;
    }
    setLines([]);
    setNote("");
    setCode("");
    onClose();
  }

  async function save() {
    if (lines.length === 0 || !note.trim() || badCost) return;
    setSaving(true);
    try {
      const result = await receiveStock({
        lines: lines.map((line) => {
          const costKobo = canSeeCosts ? nairaToKobo(line.cost) : null;
          return { variantId: line.item.variantId, quantity: line.quantity, ...(costKobo !== null ? { costKobo } : {}) };
        }),
        note: note.trim(),
      });
      toast(
        `${result.units} unit${result.units === 1 ? "" : "s"} of ${result.items} item${result.items === 1 ? "" : "s"} added to stock.${
          result.costsUpdated ? ` Cost price updated for ${result.costsUpdated} item${result.costsUpdated === 1 ? "" : "s"}.` : ""
        }`,
        { tone: "success", title: "Stock received" },
      );
      setLines([]);
      setNote("");
      onSaved();
      onClose();
    } catch (error) {
      toast(error instanceof Error ? error.message : "The stock wasn't saved.", { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal
        description="Scan each item as you unpack the delivery; every scan adds one. Supplier barcodes work once they're linked to an item."
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">{units} unit{units === 1 ? "" : "s"} · {lines.length} item{lines.length === 1 ? "" : "s"}</p>
            <div className="flex gap-2">
              <Button onClick={() => void close()} variant="outline">Cancel</Button>
              <Button disabled={lines.length === 0 || !note.trim() || badCost || saving} onClick={() => void save()} variant="secondary">
                {saving ? "Saving…" : "Add to stock"}
              </Button>
            </div>
          </div>
        }
        onClose={() => void close()}
        open={open}
        size="lg"
        title="Receive stock"
      >
        <div className="grid gap-4">
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const value = code;
              setCode("");
              void addCode(value);
            }}
          >
            <label className="sr-only" htmlFor="receive-code">Scan or type a code</label>
            <input
              autoFocus
              className="min-h-11 flex-1 rounded-md border border-border bg-surface px-3 text-sm focus:border-brand-copper focus:bg-white"
              id="receive-code"
              onChange={(event) => setCode(event.target.value)}
              placeholder="Scan with a USB scanner, or type the SKU / barcode and press Enter"
              value={code}
            />
            <Button onClick={() => setCamera(true)} type="button" variant="secondary">Camera</Button>
          </form>

          {lines.length === 0 ? (
            <p className="rounded-md bg-surface px-4 py-6 text-center text-sm text-muted">Nothing scanned yet.</p>
          ) : (
            <ul className="grid max-h-80 gap-2 overflow-y-auto">
              {lines.map(({ item, quantity, cost, currentCostKobo }) => (
                <li className="flex flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2" key={item.variantId}>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-5">{item.productName}</p>
                    <p className="text-xs text-muted">
                      {[optionsText(item.options), item.sku, `${Math.max(item.available, 0)} available now`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button aria-label="One less" className="grid size-8 place-items-center rounded-md border border-border hover:bg-surface" onClick={() => setQuantity(item.variantId, quantity - 1)} type="button">−</button>
                    <NumberInput
                      aria-label={`Units of ${item.productName}`}
                      className="h-8 w-16 rounded-md border border-border text-center tabular-nums"
                      onChange={(event) => setQuantity(item.variantId, Number(event.target.value) || 0)}
                      value={String(quantity)}
                    />
                    <button aria-label="One more" className="grid size-8 place-items-center rounded-md border border-border hover:bg-surface" onClick={() => setQuantity(item.variantId, quantity + 1)} type="button">+</button>
                  </div>
                  {canSeeCosts && (
                    <label className="flex basis-full flex-wrap items-center gap-2 text-xs text-muted sm:basis-auto">
                      <span>Cost each (NGN)</span>
                      <NumberInput
                        aria-label={`Cost of each ${item.productName} in this delivery`}
                        className={`h-8 w-28 rounded-md border px-2 text-sm text-foreground tabular-nums ${
                          cost.trim() && nairaToKobo(cost) === null ? "border-danger" : "border-border"
                        }`}
                        decimal
                        onChange={(event) => setCost(item.variantId, event.target.value)}
                        placeholder="Optional"
                        value={cost}
                      />
                      <span>
                        {currentCostKobo === undefined ? "" : currentCostKobo === null ? "No cost yet" : `Now ${naira(currentCostKobo)}`}
                      </span>
                    </label>
                  )}
                </li>
              ))}
            </ul>
          )}

          {canSeeCosts && lines.length > 0 && (
            <p className="rounded-md bg-surface px-3 py-2 text-xs leading-5 text-muted">
              <strong className="text-foreground">Cost each</strong> (only you see it) is optional: what one item of this delivery cost you.
              The item&apos;s cost becomes the average of the stock already in the shop and this delivery, so your profit stays right while
              older stock is still being sold. Leave it empty to keep the current cost.
            </p>
          )}

          <Input
            id="receive-note"
            label="Where did it come from?"
            maxLength={500}
            onChange={(event) => setNote(event.target.value)}
            placeholder="e.g. Delivery from Lagos supplier, invoice 2231"
            required
            value={note}
          />
        </div>
      </Modal>
      <ScanModal continuous onClose={() => setCamera(false)} onDetected={(value) => void addCode(value)} open={camera} title="Scan the delivery" />
    </>
  );
}
