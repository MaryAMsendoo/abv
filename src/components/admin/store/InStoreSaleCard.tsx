"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fetchStoreReceipt, type StoreReceipt } from "@/services/storeSalesApi";
import { naira, Receipt, ReceiptActions } from "./StoreBits";

/** On an in-store sale's order page: who sold it, how it was paid, and its receipt. */
export function InStoreSaleCard({ orderId, phone }: { orderId: string; phone: string }) {
  const [receipt, setReceipt] = useState<StoreReceipt | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchStoreReceipt(orderId)
      .then((result) => active && setReceipt(result))
      .catch((requestError: unknown) => active && setError(requestError instanceof Error ? requestError.message : "Couldn't load the sale."));
    return () => {
      active = false;
    };
  }, [orderId]);

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Sold in the shop</h2>
          <p className="text-sm text-muted">Paid and handed over at the till, so there&apos;s no delivery.</p>
        </div>
        {receipt && <Button onClick={() => setOpen(true)} variant="outline">View receipt</Button>}
      </div>
      {error ? (
        <p className="mt-3 text-sm text-danger" role="alert">{error}</p>
      ) : !receipt ? (
        <p className="mt-3 text-sm text-muted" role="status">Loading…</p>
      ) : (
        <dl className="mt-4 grid gap-2 text-sm">
          <div className="flex justify-between gap-4"><dt className="text-muted">Served by</dt><dd className="font-semibold">{receipt.servedBy}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Customer</dt><dd>{receipt.customerName || "Walk-in customer"}</dd></div>
          {receipt.discountKobo > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Discount</dt>
              <dd>−{naira(receipt.discountKobo)}{receipt.discountReason ? ` (${receipt.discountReason})` : ""}</dd>
            </div>
          )}
          {receipt.payments.map((payment, index) => (
            <div className="flex justify-between gap-4" key={index}>
              <dt className="text-muted">
                {payment.method === "pos" ? `POS · ${payment.terminal ?? ""}` : "Cash"}
                {payment.reference && <span className="block font-mono text-xs">Ref {payment.reference}</span>}
              </dt>
              <dd className="tabular-nums font-semibold">{naira(payment.amountKobo)}</dd>
            </div>
          ))}
        </dl>
      )}
      <Modal onClose={() => setOpen(false)} open={open} size="md" title="Receipt">
        {receipt && (
          <div className="grid gap-4">
            <Receipt receipt={receipt} />
            <ReceiptActions phone={phone} receipt={receipt} />
          </div>
        )}
      </Modal>
    </Card>
  );
}
