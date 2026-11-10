"use client";

import { Modal } from "@/components/admin/ui/Modal";
import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { CouponEditor } from "@/components/admin/coupons/CouponEditor";
import { useStepUp } from "@/components/admin/security/StepUpProvider";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import { listRealCategories, listRealProducts, type RealAdminProduct, type RealCategory } from "@/services/catalogApi";
import {
  createCoupon,
  deleteCoupon,
  fetchCoupons,
  updateCoupon,
  type CouponInput,
  type CouponStatus,
  type StaffCoupon,
} from "@/services/couponsApi";

const STATUS: Record<CouponStatus, { label: string; tone: "success" | "warning" | "neutral" | "danger" }> = {
  active: { label: "Active", tone: "success" },
  scheduled: { label: "Scheduled", tone: "warning" },
  expired: { label: "Expired", tone: "neutral" },
  used_up: { label: "Used up", tone: "neutral" },
  off: { label: "Off", tone: "danger" },
};

function discountLabel(coupon: StaffCoupon): string {
  if (coupon.discountType === "fixed") return `${formatNaira((coupon.amountOffKobo ?? 0) / 100)} off`;
  const cap = coupon.maxDiscountKobo ? ` (up to ${formatNaira(coupon.maxDiscountKobo / 100)})` : "";
  return `${coupon.percentOff}% off${cap}`;
}

function appliesTo(coupon: StaffCoupon): string {
  if (coupon.scope === "category") return coupon.categoryName ?? "A category";
  if (coupon.scope === "products") {
    const names = coupon.products.map((product) => product.name);
    return names.length <= 2 ? names.join(", ") : `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
  }
  return "Everything";
}

export function CouponsPage() {
  const stepUp = useStepUp();
  const confirm = useConfirm();
  const [coupons, setCoupons] = useState<StaffCoupon[] | null>(null);
  const [categories, setCategories] = useState<RealCategory[]>([]);
  const [products, setProducts] = useState<RealAdminProduct[]>([]);
  const [filter, setFilter] = useState<CouponStatus | "any">("any");
  const [editing, setEditing] = useState<StaffCoupon | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    try {
      setCoupons(await fetchCoupons());
    } catch (fetchError) {
      setLoadError(fetchError instanceof Error ? fetchError.message : "Could not load coupons.");
    }
  }, []);

  useEffect(() => {
    void load();
    listRealCategories().then(setCategories).catch(() => setCategories([]));
    listRealProducts().then(setProducts).catch(() => setProducts([]));
  }, [load]);

  const shown = useMemo(
    () => (coupons ?? []).filter((coupon) => filter === "any" || coupon.status === filter),
    [coupons, filter],
  );

  async function run(action: () => Promise<void>, message: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await stepUp(action);
      setNotice(message);
      setEditing(null);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function save(input: CouponInput) {
    const current = editing;
    void run(
      () => (current && current !== "new" ? updateCoupon(current.id, input) : createCoupon(input)),
      current && current !== "new" ? `${input.code} was saved.` : `${input.code} was created. Customers can use it now.`,
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={
          editing === null ? (
            <Button
              onClick={() => {
                setError("");
                setEditing("new");
              }}
            >
              New coupon
            </Button>
          ) : undefined
        }
        description="Codes customers type at checkout. Uses count while an order waits for payment and once it's paid; an unpaid order that expires gives its use back."
        eyebrow="Marketing"
        title="Coupons"
      />

      {notice && <p className="rounded-md border border-success/30 bg-success/5 p-3 text-sm text-foreground" role="status">{notice}</p>}

      <Modal
        onClose={() => setEditing(null)}
        open={editing !== null}
        size="xl"
        title={editing === null || editing === "new" ? "New coupon" : `Edit ${editing.code}`}
      >
        {editing !== null && (
        <CouponEditor
          busy={busy}
          categories={categories}
          error={error}
          existing={editing === "new" ? null : editing}
          key={editing === "new" ? "new" : editing.id}
          onCancel={() => setEditing(null)}
          onSave={save}
          products={products}
        />
        )}
      </Modal>

      {loadError ? (
        <EmptyState description={loadError} title="Coupons didn't load" />
      ) : !coupons ? (
        <p className="text-sm text-muted" role="status">Loading coupons…</p>
      ) : coupons.length === 0 ? (
        <EmptyState description="Create a code, then share it with customers." title="No coupons yet" />
      ) : (
        <section className="grid gap-4">
          <div className="max-w-xs">
            <Select id="coupon-filter" label="Show" onChange={(event) => setFilter(event.target.value as CouponStatus | "any")} value={filter}>
              <option value="any">All coupons ({coupons.length})</option>
              {(Object.keys(STATUS) as CouponStatus[]).map((status) => (
                <option key={status} value={status}>
                  {STATUS[status].label}
                </option>
              ))}
            </Select>
          </div>
          <div className="overflow-x-auto rounded-lg border border-border bg-white">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="border-b border-border bg-surface-subtle text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Discount</th>
                  <th className="px-4 py-3 font-semibold">Applies to</th>
                  <th className="px-4 py-3 font-semibold">Uses</th>
                  <th className="px-4 py-3 font-semibold">Given away</th>
                  <th className="px-4 py-3 font-semibold">Ends</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((coupon) => (
                  <tr key={coupon.id}>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-foreground">{coupon.code}</span>
                        <Badge tone={STATUS[coupon.status].tone}>{STATUS[coupon.status].label}</Badge>
                      </div>
                      {coupon.description && <p className="mt-1 text-xs text-muted">{coupon.description}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {discountLabel(coupon)}
                      {coupon.minimumSubtotalKobo > 0 && (
                        <p className="text-xs text-muted">Min. {formatNaira(coupon.minimumSubtotalKobo / 100)}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">{appliesTo(coupon)}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {coupon.uses}
                      {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatNaira(coupon.discountGivenKobo / 100)}</td>
                    <td className="px-4 py-3 text-muted">{coupon.endsAt ? formatDateTime(coupon.endsAt) : "No end"}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          disabled={busy}
                          onClick={() => {
                            setError("");
                            setEditing(coupon);
                          }}
                          variant="outline"
                        >
                          Edit
                        </Button>
                        {coupon.uses === 0 && (
                          <Button
                            disabled={busy}
                            onClick={() =>
                              void confirm({
                                title: `Delete ${coupon.code}?`,
                                description: "Customers won't be able to use this code. This can't be undone.",
                                confirmLabel: "Delete coupon",
                              }).then((yes) => {
                                if (yes) void run(() => deleteCoupon(coupon.id), `${coupon.code} was deleted.`);
                              })
                            }
                            variant="outline"
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">
            &quot;Given away&quot; counts paid orders only. A coupon that has been used can&apos;t be deleted; switch it
            off instead.
          </p>
          {error && editing === null && <p className="text-sm text-danger" role="alert">{error}</p>}
        </section>
      )}
    </div>
  );
}
