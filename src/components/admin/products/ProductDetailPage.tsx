"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { OrderStatusBadge, PublishStateBadge, StockLevelBadge } from "@/components/admin/ui/StatusBadges";
import {
  ProductForm,
  emptyProductForm,
  parseVariantGroups,
  productToFormValues,
  validateProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from "@/components/admin/products/ProductForm";
import { useAdminState } from "@/context/AdminState";
import { formatDate } from "@/data/admin/format";
import { availableStock, stockLevel } from "@/data/admin/selectors";
import { formatNaira } from "@/lib/currency";

const FIELD_IDS: Record<keyof ProductFormErrors, string> = {
  name: "product-name",
  description: "product-description",
  categoryId: "product-category",
  price: "product-price",
  compareAtPrice: "product-compare",
  imageAlt: "product-image-alt",
  image: "product-image",
  groups: "product-name",
  onHand: "product-on-hand",
  reorderPoint: "product-reorder",
};

export function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params.id;
  const {
    products,
    categories,
    orders,
    stockFor,
    updateProduct,
    setProductPublishState,
    setStock,
  } = useAdminState();

  const product = products.find((entry) => entry.id === productId);
  const record = stockFor(productId);

  const [values, setValues] = useState<ProductFormValues>(() =>
    product ? productToFormValues(product, record) : emptyProductForm,
  );
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [stockDraft, setStockDraft] = useState(() => ({
    onHand: String(record?.onHand ?? 0),
    reserved: String(record?.reserved ?? 0),
    reorderPoint: String(record?.reorderPoint ?? 10),
  }));
  const [stockErrors, setStockErrors] = useState<Record<string, string>>({});

  if (!product) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
        <PageHeading eyebrow="Store management" title="Product" />
        <EmptyState
          action={<ButtonLink href="/admin/products" variant="outline">Back to products</ButtonLink>}
          description="The record you asked for is not in the current session data. It may have been created in another browser tab."
          title="Product not found"
        />
      </div>
    );
  }

  const editingId = product.id;
  const category = categories.find((entry) => entry.id === product.categoryId);
  const appearances = orders
    .filter((order) => order.lines.some((line) => line.productId === product.id))
    .slice(0, 5);

  function patch(next: Partial<ProductFormValues>) {
    setValues((current) => ({ ...current, ...next }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = validateProductForm(values, false);
    setErrors(found);

    if (Object.keys(found).length > 0) {
      document.getElementById(FIELD_IDS[Object.keys(found)[0] as keyof ProductFormErrors])
        ?.focus();
      return;
    }

    updateProduct(editingId, {
      name: values.name.trim(),
      description: values.description.trim(),
      categoryId: values.categoryId,
      price: Number(values.price),
      compareAtPrice: values.compareAtPrice ? Number(values.compareAtPrice) : undefined,
      image: values.image,
      imageAlt: values.imageAlt.trim(),
      variants: parseVariantGroups(values),
    });
  }

  function saveStock(event: React.FormEvent) {
    event.preventDefault();
    const found: Record<string, string> = {};

    for (const key of ["onHand", "reserved", "reorderPoint"] as const) {
      const parsed = Number(stockDraft[key]);

      if (!Number.isInteger(parsed) || parsed < 0) {
        found[key] = "Enter a whole number of zero or more.";
      }
    }

    setStockErrors(found);
    if (Object.keys(found).length > 0) return;

    setStock(editingId, {
      onHand: Number(stockDraft.onHand),
      reserved: Number(stockDraft.reserved),
      reorderPoint: Number(stockDraft.reorderPoint),
    });
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description={`Created ${formatDate(product.createdAt)} · last changed ${formatDate(product.updatedAt)}`}
        eyebrow="Store management"
        title={product.name}
        action={
          <div className="flex flex-wrap gap-3">
            <PublishStateSwitch
              onToggle={() =>
                setProductPublishState(
                  product.id,
                  product.publishState === "published" ? "draft" : "published",
                )
              }
              publishState={product.publishState}
            />
            {product.publishState !== "archived" && (
              <Button
                onClick={() => setProductPublishState(product.id, "archived")}
                variant="outline"
              >
                Archive
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-white px-4 py-3">
        <PublishStateBadge state={product.publishState} />
        {record && <StockLevelBadge level={stockLevel(record)} />}
        <p className="text-sm text-muted">
          {category?.name ?? product.categoryId} · {formatNaira(product.price)}
          {record ? ` · ${availableStock(record)} units available` : " · stock not tracked"}
        </p>
      </div>

      {product.publishState === "archived" && (
        <DataNotice tone="warning">
          This product is archived. Publish it again before customers are expected to find it.
        </DataNotice>
      )}

      <div className="grid gap-8 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <form className="grid gap-6" onSubmit={submit}>
          <ProductForm
            categories={categories}
            errors={errors}
            includeStock={false}
            onAddGroup={() => patch({ groups: [...values.groups, { name: "", options: "" }] })}
            onChange={patch}
            onRemoveGroup={(index) =>
              patch({ groups: values.groups.filter((_, position) => position !== index) })
            }
            values={values}
          />
          <Card>
            <div className="flex flex-wrap gap-3">
              <Button type="submit">Save changes</Button>
              <ButtonLink href="/admin/products" variant="outline">
                Back to list
              </ButtonLink>
            </div>
          </Card>
        </form>

        <div className="grid gap-6 content-start">
          <Card>
            <h2 className="text-lg font-semibold text-foreground">Stock</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Admin-side figures. The storefront does not read stock yet, so these numbers do not
              block an order.
            </p>
            <form className="mt-5 grid gap-5" onSubmit={saveStock}>
              <Input
                error={stockErrors.onHand}
                id="stock-on-hand"
                label="On hand"
                min="0"
                onChange={(event) =>
                  setStockDraft((current) => ({ ...current, onHand: event.target.value }))
                }
                type="number"
                value={stockDraft.onHand}
              />
              <Input
                error={stockErrors.reserved}
                id="stock-reserved"
                label="Reserved"
                min="0"
                onChange={(event) =>
                  setStockDraft((current) => ({ ...current, reserved: event.target.value }))
                }
                type="number"
                value={stockDraft.reserved}
              />
              <Input
                error={stockErrors.reorderPoint}
                id="stock-reorder"
                label="Reorder point"
                min="0"
                onChange={(event) =>
                  setStockDraft((current) => ({
                    ...current,
                    reorderPoint: event.target.value,
                  }))
                }
                type="number"
                value={stockDraft.reorderPoint}
              />
              <Button type="submit" variant="secondary">
                Update stock
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-foreground">Recent appearances</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Orders in the local records that contain this product.
            </p>
            <div className="mt-4">
              <DataTable
                caption="Orders containing this product"
                columns={[
                  {
                    id: "order",
                    header: "Order",
                    render: (order) => (
                      <a
                        className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                        href={`/admin/orders/${order.id}`}
                      >
                        {order.orderNumber}
                      </a>
                    ),
                  },
                  {
                    id: "placed",
                    header: "Placed",
                    render: (order) => (
                      <span className="text-muted">{formatDate(order.createdAt)}</span>
                    ),
                  },
                  {
                    id: "status",
                    header: "Status",
                    render: (order) => <OrderStatusBadge status={order.status} />,
                  },
                ]}
                emptyState={
                  <EmptyState
                    description="No order in the local records includes this product yet."
                    title="Not ordered yet"
                  />
                }
                rowKey={(order) => order.id}
                rows={appearances}
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function PublishStateSwitch({
  publishState,
  onToggle,
}: {
  publishState: "draft" | "published" | "archived";
  onToggle: () => void;
}) {
  return (
    <Button onClick={onToggle} variant={publishState === "published" ? "outline" : "primary"}>
      {publishState === "published" ? "Unpublish" : "Publish"}
    </Button>
  );
}

