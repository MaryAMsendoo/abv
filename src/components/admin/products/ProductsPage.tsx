"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Pagination, paginate } from "@/components/admin/ui/Pagination";
import { ProductEditorModal } from "@/components/admin/products/ProductEditorModal";
import { PublishStateBadge, StockLevelBadge } from "@/components/admin/ui/StatusBadges";
import { useAdminState } from "@/context/AdminState";
import { formatDate } from "@/data/admin/format";
import { availableStock, stockLevel } from "@/data/admin/selectors";
import { formatNaira } from "@/lib/currency";
import type { AdminProductRecord } from "@/data/admin/types";

const PAGE_SIZE = 6;

const ALL = "all";

export type ProductEditorTarget =
  | { mode: "create" }
  | { mode: "edit"; productId: string };

export function ProductsPage({
  openOnLoad,
}: {
  openOnLoad?: ProductEditorTarget;
} = {}) {
  const router = useRouter();
  const { products, categories, stockFor, setProductPublishState } = useAdminState();
  const [term, setTerm] = useState("");
  const [categoryId, setCategoryId] = useState(ALL);
  const [publishState, setPublishState] = useState(ALL);
  const [page, setPage] = useState(1);
  const [pendingArchive, setPendingArchive] = useState<AdminProductRecord | null>(null);
  const [editor, setEditor] = useState<ProductEditorTarget | null>(openOnLoad ?? null);

  const editingProduct =
    editor?.mode === "edit"
      ? products.find((product) => product.id === editor.productId) ?? null
      : null;

  function closeEditor() {
    setEditor(null);

    if (openOnLoad) {
      router.push("/admin/products");
    }
  }

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return products.filter((product) => {
      const record = stockFor(product.id);

      if (categoryId !== ALL && product.categoryId !== categoryId) return false;
      if (publishState !== ALL && product.publishState !== publishState) return false;
      if (!needle) return true;

      return (
        product.name.toLowerCase().includes(needle) ||
        product.slug.includes(needle) ||
        (record?.sku.toLowerCase().includes(needle) ?? false)
      );
    });
  }, [categoryId, products, publishState, stockFor, term]);

  const visible = paginate(filtered, page, PAGE_SIZE);

  function resetPage() {
    setPage(1);
  }

  function confirmArchive() {
    if (!pendingArchive) return;
    setProductPublishState(pendingArchive.id, "archived");
    setPendingArchive(null);
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Products"
        description="Search the catalogue, change what is published, and open a product to edit its details."
        action={
          <Button onClick={() => setEditor({ mode: "create" })}>New product</Button>
        }
      />

      <DataNotice>
        Catalogue changes live in this admin session only. They do not write to the storefront
        product data checked into the repository.
      </DataNotice>

      <FilterBar
        onSearchChange={(value) => {
          setTerm(value);
          resetPage();
        }}
        resultLabel={`${filtered.length} of ${products.length} products match`}
        searchId="product-search"
        searchLabel="Search products"
        searchPlaceholder="Name or SKU"
        searchValue={term}
      >
        <Select
          id="category-filter"
          label="Category"
          onChange={(event) => {
            setCategoryId(event.target.value);
            resetPage();
          }}
          value={categoryId}
        >
          <option value={ALL}>All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Select
          id="publish-filter"
          label="Publishing"
          onChange={(event) => {
            setPublishState(event.target.value);
            resetPage();
          }}
          value={publishState}
        >
          <option value={ALL}>Any state</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </Select>
      </FilterBar>

      <DataTable
        caption="Products held in the admin catalogue records"
        columns={[
          {
            id: "product",
            header: "Product",
            render: (product) => (
              <div className="flex items-center gap-3">
                <img
                  alt=""
                  className="size-11 shrink-0 rounded-md border border-border bg-surface object-contain"
                  src={product.image}
                />
                <div className="min-w-0">
                  <button
                    className="rounded-sm font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                    onClick={() => setEditor({ mode: "edit", productId: product.id })}
                    type="button"
                  >
                    {product.name}
                  </button>
                  <p className="truncate text-xs text-muted">/{product.slug}</p>
                </div>
              </div>
            ),
          },
          {
            hideBelow: "sm",
            id: "category",
            header: "Category",
            render: (product) =>
              categories.find((category) => category.id === product.categoryId)?.name ??
              product.categoryId,
          },
          {
            id: "price",
            header: "Price",
            cellClass: "tabular-nums",
            render: (product) => formatNaira(product.price),
          },
          {
            id: "stock",
            header: "Stock",
            render: (product) => {
              const record = stockFor(product.id);

              if (!record) return <span className="text-muted">Not tracked</span>;

              return (
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-foreground">{availableStock(record)}</span>
                  <StockLevelBadge level={stockLevel(record)} />
                </div>
              );
            },
          },
          {
            id: "publish",
            header: "Publication status",
            render: (product) => <PublishStateBadge state={product.publishState} />,
          },
          {
            hideBelow: "md",
            id: "updated",
            header: "Last updated",
            render: (product) => (
              <span className="text-muted">{formatDate(product.updatedAt)}</span>
            ),
          },
          {
            id: "actions",
            header: "Actions",
            headerClass: "text-right",
            cellClass: "text-right",
            render: (product) => (
              <div className="inline-flex flex-wrap justify-end gap-2">
                {product.publishState !== "archived" && (
                  <button
                    className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                    onClick={() =>
                      setProductPublishState(
                        product.id,
                        product.publishState === "published" ? "draft" : "published",
                      )
                    }
                    type="button"
                  >
                    {product.publishState === "published" ? "Unpublish" : "Publish"}
                  </button>
                )}
                {product.publishState !== "archived" && (
                  <button
                    className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                    onClick={() => setPendingArchive(product)}
                    type="button"
                  >
                    Archive
                  </button>
                )}
                <button
                  className="inline-flex min-h-9 items-center rounded-md border border-foreground px-3 text-xs font-semibold text-foreground hover:bg-surface"
                  onClick={() => setEditor({ mode: "edit", productId: product.id })}
                  type="button"
                >
                  Edit
                </button>
              </div>
            ),
          },
        ]}
        emptyState={
          <EmptyState
            title="No products match those filters"
            description="Clear the search term or choose another category to see more of the catalogue."
            action={
              <Button
                onClick={() => {
                  setTerm("");
                  setCategoryId(ALL);
                  setPublishState(ALL);
                  resetPage();
                }}
                variant="outline"
              >
                Reset filters
              </Button>
            }
          />
        }
        rowKey={(product) => product.id}
        rows={visible}
      />

      <Pagination
        label="products"
        onPageChange={setPage}
        page={page}
        pageSize={PAGE_SIZE}
        total={filtered.length}
      />

      <ProductEditorModal
        onClose={closeEditor}
        onCreated={(created) => setEditor({ mode: "edit", productId: created.id })}
        open={editor !== null}
        product={editor?.mode === "edit" ? editingProduct : null}
      />

      <ConfirmDialog
        confirmLabel="Archive product"
        description={`${pendingArchive?.name ?? "This product"} will be hidden from management lists that show live items. You can publish it again later.`}
        onCancel={() => setPendingArchive(null)}
        onConfirm={confirmArchive}
        open={pendingArchive !== null}
        title="Archive this product?"
        tone="secondary"
      />
    </div>
  );
}
