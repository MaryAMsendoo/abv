"use client";

import { useState } from "react";
import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import { Modal } from "@/components/admin/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { findItemByCode, optionsText, receiveStock, type SellableItem } from "@/services/storeSalesApi";
import { ScanModal } from "./ScanModal";

type Line = { item: SellableItem; quantity: number };

/**
 * Receiving a delivery: scan (camera or USB scanner) or type each item's
 * code; every scan adds one. Saving adds the units to stock with a note.
 */
export function ReceiveStockModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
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
      setLines((current) => {
        const existing = current.find((line) => line.item.variantId === item.variantId);
        if (existing) return current.map((line) => (line === existing ? { ...line, quantity: line.quantity + 1 } : line));
        return [{ item, quantity: 1 }, ...current];
      });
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
    if (lines.length === 0 || !note.trim()) return;
    setSaving(true);
    try {
      const result = await receiveStock({
        lines: lines.map((line) => ({ variantId: line.item.variantId, quantity: line.quantity })),
        note: note.trim(),
      });
      toast(`${result.units} unit${result.units === 1 ? "" : "s"} of ${result.items} item${result.items === 1 ? "" : "s"} added to stock.`, { tone: "success", title: "Stock received" });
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
              <Button disabled={lines.length === 0 || !note.trim() || saving} onClick={() => void save()} variant="secondary">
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
              {lines.map(({ item, quantity }) => (
                <li className="flex flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2" key={item.variantId}>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-5">{item.productName}</p>
                    <p className="text-xs text-muted">
                      {[optionsText(item.options), item.sku, `${Math.max(item.available, 0)} available now`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button aria-label="One less" className="grid size-8 place-items-center rounded-md border border-border hover:bg-surface" onClick={() => setQuantity(item.variantId, quantity - 1)} type="button">−</button>
                    <input
                      aria-label={`Units of ${item.productName}`}
                      className="h-8 w-16 rounded-md border border-border text-center tabular-nums"
                      inputMode="numeric"
                      onChange={(event) => setQuantity(item.variantId, Number(event.target.value.replace(/\D/g, "")) || 0)}
                      value={quantity}
                    />
                    <button aria-label="One more" className="grid size-8 place-items-center rounded-md border border-border hover:bg-surface" onClick={() => setQuantity(item.variantId, quantity + 1)} type="button">+</button>
                  </div>
                </li>
              ))}
            </ul>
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
