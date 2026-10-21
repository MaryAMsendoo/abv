"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { DataTable } from "@/components/admin/ui/DataTable";
import { OrderStatusBadge } from "@/components/admin/ui/StatusBadges";
import { useAdminState } from "@/context/AdminState";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import type { AdminOrderStatus } from "@/data/admin/types";
import {
  fetchAdminOrder,
  updateAdminOrderStatus,
  verifyAdminOrderPayment,
} from "@/services/adminOrdersApi";
import type { CustomerOrder } from "@/services/storefrontApi";

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { orders: mockOrders, customers, setOrderStatus } = useAdminState();

  const [realOrder, setRealOrder] = useState<CustomerOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pending, setPending] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadOrder() {
    if (!id) return;
    try {
      const order = await fetchAdminOrder(id);
      setRealOrder(order);
    } catch {
      // Fallback to mock
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadOrder();
  }, [id]);

  const mockOrder = mockOrders.find((entry) => entry.id === id);
  const customer = customers.find((entry) => entry.id === mockOrder?.customerId);

  if (isLoading) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
        <PageHeading eyebrow="Store management" title="Order Details" />
        <p aria-busy="true" className="text-sm text-muted">
          Loading order details…
        </p>
      </div>
    );
  }

  if (!realOrder && !mockOrder) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
        <PageHeading eyebrow="Store management" title="Order" />
        <EmptyState
          action={
            <ButtonLink href="/admin/orders" variant="outline">
              Back to orders
            </ButtonLink>
          }
          description="This order is not in the system records."
          title="Order not found"
        />
      </div>
    );
  }

  // If viewing real backend order
  if (realOrder) {
    const isPending = realOrder.status === "pending";
    const isAccepted = realOrder.status === "accepted";
    const isOnTransit = realOrder.status === "on_transit";
    const isDelivered = realOrder.status === "delivered";
    const isCancelled = realOrder.status === "cancelled" || realOrder.status === "rejected";

    async function handleVerifyPayment() {
      if (!realOrder) return;
      setIsVerifying(true);
      try {
        const updated = await verifyAdminOrderPayment(realOrder.id);
        setRealOrder(updated);
        setNotice("Bank transfer payment has been verified and confirmed.");
      } catch (err: any) {
        setNotice(`Verification failed: ${err.message}`);
      } finally {
        setIsVerifying(false);
      }
    }

    async function handleStatusTransition(nextStatus: string) {
      if (!realOrder) return;
      try {
        const updated = await updateAdminOrderStatus(realOrder.id, nextStatus);
        setRealOrder(updated);
        setNotice(`Order status updated to '${nextStatus}'.`);
      } catch (err: any) {
        setNotice(`Update failed: ${err.message}`);
      }
    }

    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
        <PageHeading
          description={`Placed ${formatDateTime(realOrder.createdAt)}`}
          eyebrow="Store management"
          title={realOrder.orderNumber}
          action={
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/admin/orders" variant="outline">
                Back to orders
              </ButtonLink>

              {isPending && (
                <>
                  <Button onClick={() => void handleStatusTransition("accepted")} variant="primary">
                    Accept Order
                  </Button>
                  <Button onClick={() => void handleStatusTransition("cancelled")} variant="outline">
                    Cancel Order
                  </Button>
                </>
              )}

              {isAccepted && (
                <Button onClick={() => void handleStatusTransition("on_transit")} variant="primary">
                  Dispatch (On Transit)
                </Button>
              )}

              {isOnTransit && (
                <Button onClick={() => void handleStatusTransition("delivered")} variant="primary">
                  Mark Delivered
                </Button>
              )}

              {(isDelivered || isCancelled) && (
                <Button disabled>{isDelivered ? "Delivered" : "Cancelled"}</Button>
              )}
            </div>
          }
        />

        {notice && (
          <div className="rounded-lg border border-brand-copper/30 bg-brand-copper/5 p-4 text-sm text-foreground">
            {notice}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Order Summary */}
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
              Summary
            </h2>
            <dl className="mt-4 grid gap-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Status</dt>
                <dd>
                  <Badge tone={isDelivered ? "success" : isCancelled ? "danger" : "warning"}>
                    {realOrder.status}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Items count</dt>
                <dd className="font-semibold tabular-nums text-foreground">
                  {realOrder.items.reduce((acc, it) => acc + it.quantity, 0)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums text-foreground">
                  {formatNaira(realOrder.subtotalKobo / 100)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Delivery fee</dt>
                <dd className="tabular-nums text-foreground">
                  {formatNaira(realOrder.deliveryFeeKobo / 100)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
                <dt className="font-semibold text-foreground">Total</dt>
                <dd className="font-semibold tabular-nums text-foreground text-brand-copper">
                  {formatNaira(realOrder.totalKobo / 100)}
                </dd>
              </div>
            </dl>
          </Card>

          {/* Customer */}
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
              Customer
            </h2>
            <p className="mt-4 text-lg font-semibold text-foreground">
              {realOrder.recipientNameSnapshot}
            </p>
            <dl className="mt-3 grid gap-3 text-sm">
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="break-all text-foreground">
                  {realOrder.recipientEmailSnapshot || "No email snapshot"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Phone</dt>
                <dd className="text-foreground">{realOrder.recipientPhoneSnapshot}</dd>
              </div>
            </dl>
          </Card>

          {/* Payment */}
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
              Payment Details
            </h2>
            <dl className="mt-4 grid gap-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Method</dt>
                <dd className="font-semibold text-foreground capitalize">
                  {realOrder.paymentMethod === "paystack" ? "Paystack" : "Bank Transfer"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Status</dt>
                <dd>
                  <Badge tone={realOrder.paymentStatus === "paid" ? "success" : "warning"}>
                    {realOrder.paymentStatus}
                  </Badge>
                </dd>
              </div>
              {realOrder.paystackReference && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted">Reference</dt>
                  <dd className="font-mono text-xs text-foreground truncate max-w-[140px]">
                    {realOrder.paystackReference}
                  </dd>
                </div>
              )}
            </dl>

            {realOrder.paymentMethod === "bank_transfer" && realOrder.paymentStatus !== "paid" && (
              <div className="mt-5 border-t border-border pt-4">
                <Button
                  className="w-full !min-h-9 !px-3 !text-xs"
                  disabled={isVerifying}
                  onClick={handleVerifyPayment}
                  variant="primary"
                >
                  {isVerifying ? "Verifying..." : "Verify & Confirm Payment"}
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* Bank Transfer Receipt Image Preview if present */}
        {realOrder.paymentReceiptUrl && (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">Customer Transfer Receipt</h2>
              <a
                className="text-xs font-semibold text-brand-copper hover:underline"
                href={realOrder.paymentReceiptUrl}
                rel="noreferrer"
                target="_blank"
              >
                Open full image in new tab ↗
              </a>
            </div>
            <p className="mt-1 text-xs text-muted">
              Uploaded payment screenshot provided during checkout.
            </p>
            {realOrder.bankTransferNote && (
              <p className="mt-2 text-xs text-foreground bg-surface-subtle p-2.5 rounded border border-border">
                <strong>Customer note:</strong> {realOrder.bankTransferNote}
              </p>
            )}
            <div className="mt-4 relative h-80 w-full max-w-lg overflow-hidden rounded-md border border-border bg-surface">
              <Image
                alt="Receipt screenshot"
                className="object-contain p-2"
                fill
                src={realOrder.paymentReceiptUrl}
              />
            </div>
          </Card>
        )}

        {/* Delivery Address */}
        <Card>
          <h2 className="text-lg font-semibold text-foreground">Delivery address</h2>
          <address className="mt-3 grid gap-1 text-sm not-italic leading-6 text-foreground">
            <span className="font-semibold">{realOrder.recipientNameSnapshot}</span>
            <span>{realOrder.streetSnapshot}</span>
            {realOrder.apartmentSnapshot && <span>{realOrder.apartmentSnapshot}</span>}
            <span>
              {realOrder.citySnapshot}, {realOrder.stateSnapshot}
            </span>
            <span>{realOrder.recipientPhoneSnapshot}</span>
          </address>
        </Card>

        {/* Order Items Table */}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">Order items</h2>
            <Badge tone="neutral">{realOrder.items.length} items</Badge>
          </div>
          <DataTable
            caption="Items in this order"
            columns={[
              {
                id: "product",
                header: "Product",
                render: (item) => (
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{item.productNameSnapshot}</p>
                    <p className="text-xs text-muted">SKU: {item.skuSnapshot}</p>
                  </div>
                ),
              },
              {
                id: "unit",
                header: "Unit price",
                cellClass: "tabular-nums",
                render: (item) => formatNaira(item.unitPriceKobo / 100),
              },
              {
                id: "quantity",
                header: "Quantity",
                cellClass: "tabular-nums",
                render: (item) => item.quantity,
              },
              {
                id: "line",
                header: "Line total",
                cellClass: "text-right font-semibold tabular-nums",
                render: (item) => formatNaira(item.lineTotalKobo / 100),
              },
            ]}
            footer={
              <tr>
                <td className="px-4 py-3" colSpan={3}>
                  <span className="font-semibold text-foreground">Order total</span>
                  <span className="ml-2 text-muted">
                    includes {formatNaira(realOrder.deliveryFeeKobo / 100)} delivery
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                  {formatNaira(realOrder.totalKobo / 100)}
                </td>
              </tr>
            }
            rowKey={(item) => item.id}
            rows={realOrder.items}
          />
        </section>
      </div>
    );
  }

  // Fallback to mock order view
  if (!mockOrder) return null;
  const items = mockOrder.lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description={`Placed ${formatDateTime(mockOrder.createdAt)}`}
        eyebrow="Store management"
        title={mockOrder.orderNumber}
        action={
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/admin/orders" variant="outline">
              Back to orders
            </ButtonLink>
            {mockOrder.status === "processing" ? (
              <>
                <Button onClick={() => setPending("delivered")}>Mark delivered</Button>
                <Button onClick={() => setPending("cancelled")} variant="outline">
                  Cancel order
                </Button>
              </>
            ) : (
              <Button disabled>
                {mockOrder.status === "delivered" ? "Delivered" : "Cancelled"}
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
            Summary
          </h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Status</dt>
              <dd>
                <OrderStatusBadge status={mockOrder.status} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Items</dt>
              <dd className="font-semibold tabular-nums text-foreground">{items}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums text-foreground">{formatNaira(mockOrder.subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Delivery</dt>
              <dd className="tabular-nums text-foreground">{formatNaira(mockOrder.deliveryFee)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
              <dt className="font-semibold text-foreground">Total</dt>
              <dd className="font-semibold tabular-nums text-foreground">
                {formatNaira(mockOrder.total)}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
            Customer
          </h2>
          <p className="mt-4 text-lg font-semibold text-foreground">{mockOrder.customerName}</p>
          <dl className="mt-3 grid gap-3 text-sm">
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="break-all text-foreground">{mockOrder.contactEmail}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
            Payment
          </h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Method</dt>
              <dd className="font-semibold text-foreground">
                {mockOrder.paymentMethod === "card" ? "Card" : "Cash on delivery"}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <Card>
        <h2 className="text-lg font-semibold text-foreground">Delivery address</h2>
        <address className="mt-3 grid gap-1 text-sm not-italic leading-6 text-foreground">
          <span className="font-semibold">{mockOrder.delivery.fullName}</span>
          <span>{mockOrder.delivery.street}</span>
          <span>
            {mockOrder.delivery.city}, {mockOrder.delivery.state}
          </span>
          <span>{mockOrder.delivery.phone}</span>
        </address>
      </Card>

      <ConfirmDialog
        confirmLabel={pending === "cancelled" ? "Cancel order" : "Mark delivered"}
        description={
          pending === "cancelled"
            ? `${mockOrder.orderNumber} will be recorded as cancelled.`
            : `${mockOrder.orderNumber} will be recorded as delivered.`
        }
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) setOrderStatus(mockOrder.id, pending as AdminOrderStatus);
          setPending(null);
        }}
        open={pending !== null}
        title={pending === "cancelled" ? "Cancel this order?" : "Mark this order delivered?"}
        tone={pending === "cancelled" ? "secondary" : "primary"}
      />
    </div>
  );
}
