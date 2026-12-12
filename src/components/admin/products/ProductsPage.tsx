"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable } from "@/components/admin/ui/DataTable";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Pagination } from "@/components/admin/ui/Pagination";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { PublishStateBadge } from "@/components/admin/ui/StatusBadges";
import { formatDate } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import {
  listRealCategories,
  listRealProducts,
  updateRealProduct,
  type RealAdminProduct,
  type RealCategory,
} from "@/services/catalogApi";

import { useNoticeToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
const PAGE_SIZE = 10;
const ALL = "all";

function stockState(product: RealAdminProduct) {
  const available = Math.max(product.totalOnHand - product.totalReserved, 0);
  return available === 0 ? "out" : "healthy";
}

const kobo = (value: number) => formatNaira(value / 100);

function CostCell({ product }: { product: RealAdminProduct }) {
  const cost = product.cost;
  if (!cost || cost.minKobo === null || cost.maxKobo === null) {
    return (
      <Link className="text-xs font-semibold text-brand-copper" href="/admin/products/costs">
        Not set
      </Link>
    );
  }
  return (
    <span className="grid">
      <span>{cost.minKobo === cost.maxKobo ? kobo(cost.minKobo) : `${kobo(cost.minKobo)} – ${kobo(cost.maxKobo)}`}</span>
      {cost.missing > 0 && <span className="text-xs text-warning">{cost.missing} colour/size not set</span>}
    </span>
  );
}

function ProfitCell({ product }: { product: RealAdminProduct }) {
  const cost = product.cost;
  if (!cost || cost.minKobo === null || cost.maxKobo === null) return <span className="text-muted">—</span>;
  const price = Number(product.basePriceKobo);
  const low = price - cost.maxKobo;
  const high = price - cost.minKobo;
  const margin = price > 0 ? Math.round((low / price) * 100) : null;
  return (
    <span className="grid">
      <span className={`font-semibold ${low < 0 ? "text-danger" : "text-foreground"}`}>
        {low === high ? kobo(low) : `${kobo(low)} – ${kobo(high)}`}
      </span>
      {margin !== null && low === high && <span className="text-xs text-muted">{margin}% margin</span>}
    </span>
  );
}

export function ProductsPage() {
  const { account } = useAuth();
  const canSeeCosts = account?.permissions.includes("costs.view") ?? false;
  const [products, setProducts] = useState<RealAdminProduct[]>([]);
  const [categories, setCategories] = useState<RealCategory[]>([]);
  const [term, setTerm] = useState("");
  const [categoryId, setCategoryId] = useState(ALL);
  const [publishState, setPublishState] = useState(ALL);
  const [page, setPage] = useState(1);
  // The search as sent to the server, a moment after typing stops.
  const [search, setSearch] = useState("");
  const [total, setTotal] = useState(0);
  const [pendingArchive, setPendingArchive] = useState<RealAdminProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useNoticeToast();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    listRealCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(term.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [term]);

  // One page at a time: the server searches, filters and pages.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    listRealProducts({
      search,
      ...(categoryId !== ALL ? { categoryId } : {}),
      ...(publishState !== ALL ? { state: publishState as "draft" | "published" | "archived" } : {}),
      page,
      limit: PAGE_SIZE,
    })
      .then((result) => {
        if (!active) return;
        setProducts(result.products);
        setTotal(result.pagination.total);
        // The page emptied (e.g. its last product was archived out of this filter).
        if (result.products.length === 0 && page > 1) setPage(page - 1);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "The product catalogue could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry, search, categoryId, publishState, page]);

  const filtering = search !== "" || categoryId !== ALL || publishState !== ALL;

  async function changePublication(
    product: RealAdminProduct,
    publicationState: RealAdminProduct["publicationState"],
  ) {
    setSavingId(product.id);
    setError("");
    setNotice("");
    try {
      await updateRealProduct(product.id, { publicationState });
      // Load the page again: with a status filter on, the product may leave it.
      setRetry((current) => current + 1);
      setNotice(
        publicationState === "published"
          ? `${product.name} is in the shop now.`
          : publicationState === "archived"
            ? `${product.name} is archived and hidden from the shop. Restore it any time from Products (Status: Archived).`
            : `${product.name} is a draft now, hidden from the shop.`,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The product publication state could not be updated.",
      );
    } finally {
      setSavingId(null);
      setPendingArchive(null);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Products"
        title="Products"
        description="Everything you sell. Click a product to edit it."
        action={<ButtonLink href="/admin/products/new">New product</ButtonLink>}
      />

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          <span>{error}</span>
          <Button onClick={() => setRetry((current) => current + 1)} variant="outline">Retry</Button>
        </div>
      )}
      {notice && <p className="rounded-md border border-success/30 bg-success/5 p-3 text-sm text-success" role="status">{notice}</p>}

      <FilterBar
        onSearchChange={(value) => {
          setTerm(value);
          setPage(1);
        }}
        resultLabel={filtering ? `${total} ${total === 1 ? "product matches" : "products match"}` : `${total} ${total === 1 ? "product" : "products"}`}
        searchId="product-search"
        searchLabel="Search products"
        searchPlaceholder="Name or slug"
        searchValue={term}
      >
        <Select
          id="category-filter"
          label="Category"
          onChange={(event) => {
            setCategoryId(event.target.value);
            setPage(1);
          }}
          value={categoryId}
        >
          <option value={ALL}>All categories</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </Select>
        <Select
          id="publish-filter"
          label="Publishing"
          onChange={(event) => {
            setPublishState(event.target.value);
            setPage(1);
          }}
          value={publishState}
        >
          <option value={ALL}>Any state</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </Select>
      </FilterBar>

      {loading && products.length === 0 ? (
        <p aria-live="polite" className="py-12 text-center text-sm text-muted">Loading products…</p>
      ) : error && products.length === 0 ? (
        <EmptyState
          action={<Button onClick={() => { setError(""); setLoading(true); setRetry((current) => current + 1); }} variant="outline">Retry</Button>}
          description="Products didn't load. Try again in a moment."
          title="Products unavailable"
        />
      ) : products.length === 0 && !filtering ? (
        <EmptyState
          action={<ButtonLink href="/admin/products/new">Create a product</ButtonLink>}
          description="Create the first product in the live catalog."
          title="No products yet"
        />
      ) : (
        <>
          <DataTable
            caption="Your products"
            columns={[
              {
                id: "product",
                header: "Product",
                render: (product) => (
                  <div className="flex items-center gap-3">
                    {product.imageUrl ? (
                      <img alt={product.imageAlt ?? ""} className="size-11 shrink-0 rounded-md border border-border bg-surface object-contain" src={product.imageUrl} />
                    ) : (
                      <div aria-label="No product image" className="size-11 shrink-0 rounded-md border border-border bg-surface" role="img" />
                    )}
                    <div className="min-w-0">
                      <Link className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline" href={`/admin/products/${product.id}`}>
                        {product.name}
                      </Link>
                      <p className="truncate text-xs text-muted">/{product.slug}</p>
                    </div>
                  </div>
                ),
              },
              { hideBelow: "sm", id: "category", header: "Category", render: (product) => product.categoryName },
              { id: "price", header: "Price", cellClass: "tabular-nums whitespace-nowrap", render: (product) => formatNaira(Number(product.basePriceKobo) / 100) },
              // Cost price and profit per item: the Super Admin only (the server sends them only to costs.view).
              ...(canSeeCosts
                ? [
                    { id: "cost", header: "Cost", cellClass: "tabular-nums whitespace-nowrap", render: (product: RealAdminProduct) => <CostCell product={product} /> },
                    { id: "profit", header: "Profit each", cellClass: "tabular-nums whitespace-nowrap", render: (product: RealAdminProduct) => <ProfitCell product={product} /> },
                  ]
                : []),
              {
                id: "stock",
                header: "Available",
                render: (product) => (
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-foreground">{Math.max(product.totalOnHand - product.totalReserved, 0)}</span>
                    <Badge tone={stockState(product) === "out" ? "danger" : "success"}>
                      {stockState(product) === "out" ? "Out of stock" : "In stock"}
                    </Badge>
                  </div>
                ),
              },
              { id: "publish", header: "Status", render: (product) => <PublishStateBadge state={product.publicationState} /> },
              { hideBelow: "md", id: "updated", header: "Updated", render: (product) => <span className="text-muted">{formatDate(product.updatedAt)}</span> },
              {
                id: "actions",
                header: "Actions",
                headerClass: "text-right",
                cellClass: "text-right",
                render: (product) => (
                  <div className="inline-flex flex-wrap justify-end gap-2">
                    {product.publicationState !== "archived" && (
                      <button
                        className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface disabled:opacity-50"
                        disabled={savingId === product.id}
                        onClick={() => void changePublication(product, product.publicationState === "published" ? "draft" : "published")}
                        type="button"
                      >
                        {product.publicationState === "published" ? "Unpublish" : "Publish"}
                      </button>
                    )}
                    {product.publicationState !== "archived" && (
                      <button
                        className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface disabled:opacity-50"
                        disabled={savingId === product.id}
                        onClick={() => setPendingArchive(product)}
                        type="button"
                      >
                        Archive
                      </button>
                    )}
                    {product.publicationState === "archived" && (
                      <button
                        className="min-h-9 rounded-md border border-brand-copper px-3 text-xs font-semibold text-brand-copper hover:bg-brand-copper hover:text-white disabled:opacity-50"
                        disabled={savingId === product.id}
                        onClick={() => void changePublication(product, "published")}
                        type="button"
                      >
                        Restore to shop
                      </button>
                    )}
                    <ButtonLink className="min-h-9 rounded-md px-3 py-1 text-xs" href={`/admin/products/${product.id}`} variant="outline">Edit</ButtonLink>
                  </div>
                ),
              },
            ]}
            emptyState={
              <EmptyState
                title="No products match those filters"
                description="Clear the search or choose different filters."
                action={<Button onClick={() => { setTerm(""); setCategoryId(ALL); setPublishState(ALL); setPage(1); }} variant="outline">Reset filters</Button>}
              />
            }
            rowKey={(product) => product.id}
            rows={products}
          />
          <Pagination label="products" onPageChange={setPage} page={page} pageSize={PAGE_SIZE} total={total} />
        </>
      )}
      <ConfirmDialog
        confirmLabel="Archive product"
        description={`${pendingArchive?.name ?? "This product"} will no longer be shown as an active storefront item. You can restore it later by changing its publication state.`}
        onCancel={() => setPendingArchive(null)}
        onConfirm={() => {
          if (pendingArchive) void changePublication(pendingArchive, "archived");
        }}
        open={pendingArchive !== null}
        title="Archive this product?"
        tone="secondary"
      />
    </div>
  );
}
