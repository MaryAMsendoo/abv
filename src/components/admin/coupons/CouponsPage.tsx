"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Pagination, paginate } from "@/components/admin/ui/Pagination";
import { CouponEditor } from "@/components/admin/coupons/CouponEditor";
import { useAdminState } from "@/context/AdminState";
import { formatDate } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import type { AdminCouponRecord, AdminCouponScope } from "@/data/admin/types";

const PAGE_SIZE = 6;

const ALL = "all";

const SCOPES: AdminCouponScope[] = ["all-products", "category", "single-product"];

const SCOPE_LABEL: Record<AdminCouponScope, string> = {
  "all-products": "All products",
  category: "Category",
  "single-product": "Single product",
};

function discountLabel(coupon: AdminCouponRecord) {
  return coupon.discountType === "percent"
    ? `${coupon.value}%`
    : formatNaira(coupon.value);
}

export function CouponsPage() {
  const { coupons, categories, products, saveCoupon, deleteCoupon, toggleCouponActive } =
    useAdminState();

  const [term, setTerm] = useState("");
  const [state, setState] = useState<string>(ALL);
  const [scope, setScope] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminCouponRecord | null>(null);

  const editing = coupons.find((coupon) => coupon.id === editingId) ?? null;
  const editorOpen = creating || editing !== null;

  function scopeName(coupon: AdminCouponRecord) {
    if (coupon.scope === "category") {
      return (
        categories.find((category) => category.id === coupon.scopeTarget)?.name ??
        coupon.scopeTarget ??
        "Unset category"
      );
    }

    if (coupon.scope === "single-product") {
      return (
        products.find((product) => product.id === coupon.scopeTarget)?.name ??
        coupon.scopeTarget ??
        "Unset product"
      );
    }

    return "No restriction";
  }

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return coupons.filter((coupon) => {
      if (state !== ALL && String(coupon.active) !== state) return false;
      if (scope !== ALL && coupon.scope !== scope) return false;
      if (!needle) return true;

      return (
        coupon.code.toLowerCase().includes(needle) ||
        coupon.description.toLowerCase().includes(needle)
      );
    });
  }, [coupons, scope, state, term]);

  const visible = paginate(filtered, page, PAGE_SIZE);

  function resetFilters() {
    setTerm("");
    setState(ALL);
    setScope(ALL);
    setPage(1);
  }

  function closeEditor() {
    setCreating(false);
    setEditingId(null);
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    deleteCoupon(pendingDelete.id);
    if (pendingDelete.id === editingId) closeEditor();
    setPendingDelete(null);
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description="Record a code, its discount and its window so the team can talk about the same offer."
        eyebrow="Store management"
        title="Coupons"
        action={
          <Button
            onClick={() => {
              setEditingId(null);
              setCreating(true);
            }}
          >
            New coupon
          </Button>
        }
      />

      <DataNotice tone="warning">
        Coupons are stored in this admin session only. Nothing here is applied to the cart or
        checkout totals, and the rules for stacking, eligibility and scheduling are still undefined,
        so a code saved here is a record and not a live discount.
      </DataNotice>

      {editorOpen && (
        <CouponEditor
          key={editing?.id ?? "new"}
          categories={categories}
          existing={editing}
          onCancel={closeEditor}
          onSave={(coupon) => {
            saveCoupon(coupon);
            closeEditor();
          }}
          products={products}
          takenCodes={coupons
            .filter((coupon) => coupon.id !== editing?.id)
            .map((coupon) => coupon.code.toUpperCase())}
          takenIds={coupons.map((coupon) => coupon.id)}
        />
      )}

      <FilterBar
        onSearchChange={(value) => {
          setTerm(value);
          setPage(1);
        }}
        resultLabel={`${filtered.length} of ${coupons.length} coupons match`}
        searchId="coupon-search"
        searchLabel="Search coupons"
        searchPlaceholder="Code or note"
        searchValue={term}
      >
        <Select
          id="coupon-state-filter"
          label="Status"
          onChange={(event) => {
            setState(event.target.value);
            setPage(1);
          }}
          value={state}
        >
          <option value={ALL}>Any status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </Select>
        <Select
          id="coupon-scope-filter"
          label="Scope"
          onChange={(event) => {
            setScope(event.target.value);
            setPage(1);
          }}
          value={scope}
        >
          <option value={ALL}>Any scope</option>
          {SCOPES.map((entry) => (
            <option key={entry} value={entry}>
              {SCOPE_LABEL[entry]}
            </option>
          ))}
        </Select>
      </FilterBar>

      <DataTable
        caption="Coupon codes recorded in the admin session"
        columns={[
          {
            id: "code",
            header: "Code",
            render: (coupon) => (
              <div className="min-w-0">
                <p className="font-semibold text-foreground">{coupon.code}</p>
                <p className="max-w-[18rem] truncate text-xs text-muted">
                  {coupon.description || "No note"}
                </p>
              </div>
            ),
          },
          {
            id: "discount",
            header: "Discount",
            cellClass: "tabular-nums",
            render: (coupon) => discountLabel(coupon),
          },
          {
            id: "minimum",
            header: "Minimum spend",
            cellClass: "tabular-nums",
            render: (coupon) =>
              coupon.minimumSpend > 0 ? formatNaira(coupon.minimumSpend) : "None",
          },
          {
            id: "scope",
            header: "Applies to",
            render: (coupon) => (
              <div className="min-w-0">
                <p className="text-foreground">{SCOPE_LABEL[coupon.scope]}</p>
                <p className="truncate text-xs text-muted">{scopeName(coupon)}</p>
              </div>
            ),
          },
          {
            id: "window",
            header: "Window",
            render: (coupon) => (
              <span className="text-muted">
                {formatDate(coupon.startsAt)} – {formatDate(coupon.endsAt)}
              </span>
            ),
          },
          {
            id: "usage",
            header: "Redeemed",
            cellClass: "tabular-nums",
            render: (coupon) => `${coupon.redemptions} / ${coupon.usageLimit}`,
          },
          {
            id: "state",
            header: "Status",
            render: (coupon) => (
              <Badge tone={coupon.active ? "success" : "neutral"}>
                {coupon.active ? "Active" : "Inactive"}
              </Badge>
            ),
          },
          {
            id: "actions",
            header: "Actions",
            headerClass: "text-right",
            cellClass: "text-right",
            render: (coupon) => (
              <div className="inline-flex flex-wrap justify-end gap-2">
                <button
                  className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                  onClick={() => toggleCouponActive(coupon.id)}
                  type="button"
                >
                  {coupon.active ? "Deactivate" : "Activate"}
                </button>
                <button
                  className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                  onClick={() => {
                    setCreating(false);
                    setEditingId(coupon.id);
                  }}
                  type="button"
                >
                  Edit
                </button>
                <button
                  className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                  onClick={() => setPendingDelete(coupon)}
                  type="button"
                >
                  Delete
                </button>
              </div>
            ),
          },
        ]}
        emptyState={
          <EmptyState
            action={
              <Button onClick={resetFilters} variant="outline">
                Reset filters
              </Button>
            }
            description="Clear the search term or choose another status to see the rest of the codes."
            title="No coupons match those filters"
          />
        }
        rowKey={(coupon) => coupon.id}
        rows={visible}
      />

      <Pagination
        label="coupons"
        onPageChange={setPage}
        page={page}
        pageSize={PAGE_SIZE}
        total={filtered.length}
      />

      <ConfirmDialog
        confirmLabel="Delete coupon"
        description={`${pendingDelete?.code ?? "This coupon"} will be removed from the admin session. Nothing changes at checkout, because no coupon is applied there.`}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        open={pendingDelete !== null}
        title="Delete this coupon?"
        tone="secondary"
      />
    </div>
  );
}
