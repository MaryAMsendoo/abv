"use client";

import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from "@/lib/status-labels";
import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { formatDateTime } from "@/data/admin/format";
import { useAuth } from "@/context/auth-context";
import { OrderRefunds } from "@/components/admin/orders/OrderRefunds";
import { OrderBankTransferCard } from "@/components/admin/orders/OrderBankTransferCard";
import { formatNaira } from "@/lib/currency";
import {
  collectAdminCodPayment,
  fetchAdminOrder,
  updateAdminOrderStatus,
  type AdminOrderDetail,
  type AdminOrderStatus,
} from "@/services/adminOrdersApi";

import { useNoticeToast } from "@/components/ui/Toast";
import { OrderItemPhoto } from "@/components/shared/OrderItemPhoto";
import { InStoreSaleCard } from "@/components/admin/store/InStoreSaleCard";
function statusTone(status: AdminOrderStatus): "brand" | "success" | "danger" | "warning" {
  if (status === "delivered") return "success";
  if (status === "rejected" || status === "cancelled") return "danger";
  if (status === "accepted" || status === "on_transit") return "brand";
  return "warning";
}

export function OrderDetailPage() {
  const confirm = useConfirm();
  const { id } = useParams<{ id: string }>();
  const { account } = useAuth();
  const canDecide = account?.permissions.includes("orders.decide") ?? false;
  const canFulfill = account?.permissions.includes("orders.fulfill") ?? false;
  const canCollectCod = account?.permissions.includes("orders.cod.collect") ?? false;
  const canVerifyTransfers = account?.permissions.includes("payments.verify") ?? false;
  const [detail, setDetail] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useNoticeToast();
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchAdminOrder(id)
      .then((response) => {
        if (active) setDetail(response);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setDetail(null);
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load this order.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  async function reloadDetail() {
    const updated = await fetchAdminOrder(id);
    setDetail(updated);
    setNote("");
  }

  async function transition(status: AdminOrderStatus) {
    if (!detail) return;
    setSaving(true);
    setActionError("");
    setNotice("");
    try {
      await updateAdminOrderStatus(detail.order.id, status, note.trim() || undefined);
      await reloadDetail();
      setNotice(`Order is now: ${orderStatusLabel(status)}.`);
    } catch (requestError) {
      setActionError(
        requestError instanceof Error ? requestError.message : "The order update failed.",
      );
    } finally {
      setSaving(false);
    }
  }

  // The bank transfer was confirmed on this page: accept the order with it.
  async function afterTransferPaid() {
    if (!detail) return;
    if (canDecide && detail.order.status === "pending") {
      await updateAdminOrderStatus(detail.order.id, "accepted", note.trim() || "Bank transfer confirmed");
      await reloadDetail();
      setNotice("Payment confirmed and the order accepted. The customer has been emailed.");
    } else {
      await reloadDetail();
      setNotice("Payment confirmed. Someone who can accept orders can now accept it.");
    }
  }

  async function afterTransferRejected() {
    await reloadDetail();
    setNotice("Payment rejected. The order was cancelled, its stock released and the customer emailed.");
  }

  async function collectCod() {
    if (!detail) return;
    setSaving(true);
    setActionError("");
    setNotice("");
    try {
      await collectAdminCodPayment(detail.order.id, note.trim() || undefined);
      await reloadDetail();
      setNotice("Cash-on-delivery payment was recorded as collected.");
    } catch (requestError) {
      setActionError(
        requestError instanceof Error ? requestError.message : "COD collection failed.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p className="py-12 text-center text-sm text-muted" role="status">
        Loading order details...
      </p>
    );
  }

  if (!detail) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
        <PageHeading eyebrow="Orders" title="Order" />
        <EmptyState
          action={
            error.toLowerCase().includes("not found") ? (
              <ButtonLink href="/admin/orders" variant="outline">Back to orders</ButtonLink>
            ) : (
              <Button onClick={() => setRetry((current) => current + 1)} variant="outline">Try again</Button>
            )
          }
          description={error || "This order couldn't be found."}
          title={error.toLowerCase().includes("not found") ? "Order not found" : "Order unavailable"}
        />
      </div>
    );
  }

  const { order, statusHistory, paymentDetails } = detail;
  const items = order.items ?? [];
  const isPending = order.status === "pending";
  // Nothing ships unpaid: online orders can be accepted only once paid.
  const awaitingPayment = order.paymentMethod !== "cash_on_delivery" && order.paymentStatus !== "paid";
  const isAccepted = order.status === "accepted";
  const isOnTransit = order.status === "on_transit";
  // Bank-transfer orders: a way to the transfer's own page with its receipt.
  const transferLink =
    paymentDetails.bankTransferId && canVerifyTransfers
      ? `/admin/payments/bank-transfers/${paymentDetails.bankTransferId}`
      : null;
  const codCollectionAvailable =
    order.paymentMethod === "cash_on_delivery" &&
    order.paymentStatus !== "paid" &&
    canCollectCod;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description={`Placed ${formatDateTime(order.createdAt)}`}
        eyebrow="Orders"
        title={order.orderNumber}
        action={<ButtonLink href="/admin/orders" variant="outline">Back to orders</ButtonLink>}
      />

      {notice && (
        <p className="rounded-lg border border-success/30 bg-success/5 p-4 text-sm text-foreground" role="status">
          {notice}
        </p>
      )}
      {actionError && (
        <p className="rounded-lg border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
          {actionError}
        </p>
      )}

      {(isPending && canDecide) || (isAccepted && (canFulfill || canDecide)) ||
      (isOnTransit && (canFulfill || canDecide)) || codCollectionAvailable || transferLink ? (
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
            Order actions
          </h2>
          <Textarea
            id="order-action-note"
            label="Staff note (optional)"
            maxLength={1000}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Record the reason or context for this action"
            value={note}
          />
          {isPending && canDecide && awaitingPayment && (
            <p className="mt-4 rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-sm text-foreground">
              {paymentDetails.bankTransferId
                ? "Check the bank transfer receipt below. Confirming the money there accepts the order."
                : "Waiting for payment. This order can be accepted once the customer's payment is confirmed; if it isn't paid in time it is cancelled automatically and its stock released."}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            {isPending && canDecide && (
              <>
                <Button
                  disabled={saving || awaitingPayment}
                  onClick={() => void transition("accepted")}
                  title={awaitingPayment ? "Waiting for the customer's payment" : undefined}
                >
                  Accept order
                </Button>
                <Button disabled={saving} onClick={() => void transition("rejected")} variant="outline">
                  Reject order
                </Button>
              </>
            )}
            {isAccepted && canFulfill && (
              <Button disabled={saving} onClick={() => void transition("on_transit")}>
                Dispatch order
              </Button>
            )}
            {isOnTransit && canFulfill && (
              <Button disabled={saving} onClick={() => void transition("delivered")}>
                Mark delivered
              </Button>
            )}
            {(isAccepted || isOnTransit) && canDecide && (
              <Button
                disabled={saving}
                onClick={() =>
                  void confirm({
                    title: "Cancel this order?",
                    description:
                      "The items go back on sale and the customer gets an email. If they paid, the Super Admin sends the refund from the Refunds box below.",
                    confirmLabel: "Cancel order",
                    cancelLabel: "Keep order",
                  }).then((yes) => {
                    if (yes) void transition("cancelled");
                  })
                }
                variant="outline"
              >
                Cancel order
              </Button>
            )}
            {codCollectionAvailable && (
              <Button disabled={saving} onClick={() => void collectCod()} variant="secondary">
                Record COD collection
              </Button>
            )}
            {transferLink && (
              <ButtonLink href={transferLink} variant="outline">
                Check bank transfer receipt
              </ButtonLink>
            )}
            {saving && <span className="self-center text-sm text-muted">Saving...</span>}
          </div>
        </Card>
      ) : null}

      {paymentDetails.bankTransferId && (
        <OrderBankTransferCard
          onPaid={afterTransferPaid}
          onRejected={afterTransferRejected}
          transferId={paymentDetails.bankTransferId}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">Summary</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Order status</dt>
              <dd><Badge tone={statusTone(order.status)}>{orderStatusLabel(order.status)}</Badge></dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Items count</dt>
              <dd className="font-semibold tabular-nums text-foreground">{items.reduce((sum, item) => sum + item.quantity, 0)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums text-foreground">{formatNaira(order.subtotalKobo / 100)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Delivery fee</dt>
              <dd className="tabular-nums text-foreground">{formatNaira(order.deliveryFeeKobo / 100)}</dd>
            </div>
            {order.discountKobo > 0 && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
                <dd className="tabular-nums text-foreground">−{formatNaira(order.discountKobo / 100)}</dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
              <dt className="font-semibold text-foreground">Total</dt>
              <dd className="font-semibold tabular-nums text-brand-copper">{formatNaira(order.totalKobo / 100)}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">Customer</h2>
          <p className="mt-4 text-lg font-semibold text-foreground">{order.recipientNameSnapshot}</p>
          <dl className="mt-3 grid gap-3 text-sm">
            <div><dt className="text-muted">Email</dt><dd className="break-all text-foreground">{order.recipientEmailSnapshot ?? "No email provided"}</dd></div>
            <div><dt className="text-muted">Phone</dt><dd className="text-foreground">{order.recipientPhoneSnapshot}</dd></div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">Payment</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Method</dt>
              <dd className="font-semibold text-foreground">
                {paymentMethodLabel(order.paymentMethod)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Status</dt>
              <dd><Badge tone={order.paymentStatus === "paid" ? "success" : "warning"}>{paymentStatusLabel(order.paymentStatus)}</Badge></dd>
            </div>
            {order.paystackReference && (
              <div><dt className="text-muted">Paystack reference</dt><dd className="break-all font-mono text-xs text-foreground">{order.paystackReference}</dd></div>
            )}
            {paymentDetails.verifiedAt && (
              <div>
                <dt className="text-muted">Confirmed {paymentDetails.verifiedBy ? `by ${paymentDetails.verifiedBy}` : ""}</dt>
                <dd className="text-foreground">{formatDateTime(paymentDetails.verifiedAt)}</dd>
              </div>
            )}
          </dl>
          {paymentDetails.codCollection && (
            <div className="mt-4 border-t border-border pt-4 text-sm">
              <h3 className="font-semibold text-foreground">Cash collected (old cash-on-delivery order)</h3>
              <p className="mt-2 text-muted">
                {formatNaira(Number(paymentDetails.codCollection.amountKobo) / 100)} collected
                {paymentDetails.codCollection.collectedBy ? ` by ${paymentDetails.codCollection.collectedBy}` : ""}
              </p>
              <p className="text-muted">{formatDateTime(paymentDetails.codCollection.collectedAt)}</p>
              {paymentDetails.codCollection.note && <p className="mt-1 text-foreground">{paymentDetails.codCollection.note}</p>}
            </div>
          )}
        </Card>
      </div>

      {order.paymentMethod === "in_store" ? (
        <InStoreSaleCard orderId={order.id} phone={order.recipientPhoneSnapshot ?? ""} />
      ) : (
      <Card>
        <h2 className="text-lg font-semibold text-foreground">Delivery address</h2>
        <address className="mt-3 grid gap-1 text-sm not-italic leading-6 text-foreground">
          <span className="font-semibold">{order.recipientNameSnapshot}</span>
          <span>{order.streetSnapshot}</span>
          {order.apartmentSnapshot && <span>{order.apartmentSnapshot}</span>}
          <span>{order.citySnapshot}, {order.stateSnapshot}</span>
          {order.postalCodeSnapshot && <span>{order.postalCodeSnapshot}</span>}
          <span>{order.recipientPhoneSnapshot}</span>
        </address>
      </Card>
      )}

      <section>
        <h2 className="mb-3 text-lg font-semibold text-foreground">Order items</h2>
        <DataTable
          caption="Items in this order"
          columns={[
            {
              id: "product",
              header: "Product",
              render: (item) => (
                <div className="flex items-center gap-3">
                <OrderItemPhoto item={item} />
                <div>
                  <p className="font-semibold text-foreground">{item.productNameSnapshot}</p>
                  <p className="text-xs text-muted">SKU: {item.skuSnapshot}</p>
                  {Object.keys(item.selectedOptionsSnapshot ?? {}).length > 0 && (
                    <p className="text-xs text-muted">
                      {Object.entries(item.selectedOptionsSnapshot).map(([key, value]) => `${key}: ${value}`).join(", ")}
                    </p>
                  )}
                </div>
                </div>
              ),
            },
            { id: "unit", header: "Unit price", cellClass: "tabular-nums", render: (item) => formatNaira(item.unitPriceKobo / 100) },
            { id: "quantity", header: "Quantity", cellClass: "tabular-nums", render: (item) => item.quantity },
            { id: "line", header: "Line total", cellClass: "text-right font-semibold tabular-nums", render: (item) => formatNaira(item.lineTotalKobo / 100) },
          ]}
          rowKey={(item) => item.id}
          rows={items}
        />
      </section>

      <OrderRefunds onChanged={() => void reloadDetail()} orderId={detail.order.id} />

      <section>
        <h2 className="mb-3 text-lg font-semibold text-foreground">Order status history</h2>
        {statusHistory.length === 0 ? (
          <p className="text-sm text-muted">No status history is available for this order.</p>
        ) : (
          <DataTable
            caption="Order status history and staff notes"
            columns={[
              { id: "date", header: "Date", render: (entry) => formatDateTime(entry.createdAt) },
              { id: "change", header: "Status change", render: (entry) => `${entry.previousStatus ? orderStatusLabel(entry.previousStatus) : "Placed"} → ${orderStatusLabel(entry.nextStatus)}` },
              { id: "actor", header: "Changed by", render: (entry) => entry.actorName ?? "System" },
              { id: "note", header: "Note", render: (entry) => entry.note ?? "—" },
            ]}
            rowKey={(entry) => entry.id}
            rows={statusHistory}
          />
        )}
      </section>
    </div>
  );
}
