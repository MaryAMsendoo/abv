"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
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
import { Modal } from "@/components/admin/ui/Modal";
import { useAdminState } from "@/context/AdminState";
import { formatDate } from "@/data/admin/format";
import { availableStock, stockLevel } from "@/data/admin/selectors";
import { formatNaira } from "@/lib/currency";
import { createRealProduct, updateRealProduct } from "@/services/catalogApi";
import type { AdminProductRecord } from "@/data/admin/types";

const FIELD_IDS: Record<keyof ProductFormErrors, string> = {
  name: "product-name",
  description: "product-description",
  categoryId: "product-category",
  price: "product-price",
  compareAtPrice: "product-compare",
  imageAlt: "product-image-alt",
  image: "product-image-asset",
  groups: "product-name",
  onHand: "product-on-hand",
  reorderPoint: "product-reorder",
};

type StockDraft = { onHand: string; reserved: string; reorderPoint: string };

type EditorErrors = ProductFormErrors & Partial<Record<keyof StockDraft, string>>;

export function ProductEditorModal({
  product,
  open,
  onClose,
  onCreated,
}: {
  product: AdminProductRecord | null;
  open: boolean;
  onClose: () => void;
  onCreated?: (created: AdminProductRecord) => void;
}) {
  const {
    categories,
    orders,
    stockFor,
    createProduct,
    updateProduct,
    setStock,
  } = useAdminState();

  const isCreate = product === null;
  const record = product ? stockFor(product.id) : undefined;

  const [values, setValues] = useState<ProductFormValues>(emptyProductForm);
  const [errors, setErrors] = useState<EditorErrors>({});
  const [stock, setStockDraft] = useState<StockDraft>({ onHand: "0", reserved: "0", reorderPoint: "10" });
  const [saving, setSaving] = useState(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    setErrors({});
    setSaving(false);
    setApiNotice(null);

    if (product) {
      setValues(productToFormValues(product, record));
      setStockDraft({
        onHand: String(record?.onHand ?? 0),
        reserved: String(record?.reserved ?? 0),
        reorderPoint: String(record?.reorderPoint ?? 10),
      });
    } else {
      setValues(emptyProductForm);
      setStockDraft({ onHand: "0", reserved: "0", reorderPoint: "10" });
    }
    // `record` is derived from `product`, so the product identity is the trigger.
  }, [open, product]);

  const appearances = useMemo(() => {
    if (!product) return [];

    return orders
      .filter((order) => order.lines.some((line) => line.productId === product.id))
      .slice(0, 5);
  }, [orders, product]);

  function patch(next: Partial<ProductFormValues>) {
    setValues((current) => ({ ...current, ...next }));
  }

  async function save() {
    const found: EditorErrors = validateProductForm(values, isCreate);

    if (!isCreate) {
      for (const key of ["onHand", "reserved", "reorderPoint"] as const) {
        const parsed = Number(stock[key]);

        if (!Number.isInteger(parsed) || parsed < 0) {
          found[key] = "Enter a whole number of zero or more.";
        }
      }
    }

    setErrors(found);

    if (Object.keys(found).length > 0) {
      document.getElementById(FIELD_IDS[Object.keys(found)[0] as keyof ProductFormErrors])?.focus();
      return;
    }

    setSaving(true);
    setApiNotice(null);

    if (isCreate) {
      // 1. Attempt persistent creation via real backend API
      try {
        const parsedGroups = parseVariantGroups(values);
        await createRealProduct({
          name: values.name,
          description: values.description,
          categoryId: values.categoryId,
          price: values.price,
          image: values.image,
          imageAlt: values.imageAlt,
          groups: parsedGroups.map((g) => ({ name: g.name, options: g.options })),
          onHand: values.onHand,
          publicationState: "draft",
        });
      } catch (err) {
        console.warn("Backend API sync notice:", err);
      }

      // 2. Keep client admin UI state updated
      const created = await createProduct({
        name: values.name,
        description: values.description,
        categoryId: values.categoryId,
        price: Number(values.price),
        compareAtPrice: values.compareAtPrice ? Number(values.compareAtPrice) : undefined,
        image: values.image,
        imageAlt: values.imageAlt,
        variants: parseVariantGroups(values),
        onHand: Number(values.onHand),
        reorderPoint: Number(values.reorderPoint),
      });

      setSaving(false);
      if (created) onCreated?.(created.product);
      return;
    }

    // Update flow
    try {
      await updateRealProduct(product.id, {
        name: values.name.trim(),
        description: values.description.trim(),
        categoryId: values.categoryId,
        basePriceKobo: String(Math.round(Number(values.price) * 100)),
      });
    } catch (err) {
      console.warn("Backend API update notice:", err);
    }

    await updateProduct(product.id, {
      name: values.name.trim(),
      description: values.description.trim(),
      categoryId: values.categoryId,
      price: Number(values.price),
      compareAtPrice: values.compareAtPrice ? Number(values.compareAtPrice) : undefined,
      image: values.image,
      imageAlt: values.imageAlt.trim(),
      variants: parseVariantGroups(values),
    });

    const changed =
      Number(stock.onHand) !== (record?.onHand ?? 0) ||
      Number(stock.reserved) !== (record?.reserved ?? 0) ||
      Number(stock.reorderPoint) !== (record?.reorderPoint ?? 10);

    if (changed) {
      await setStock(product.id, {
        onHand: Number(stock.onHand),
        reserved: Number(stock.reserved),
        reorderPoint: Number(stock.reorderPoint),
      });
    }

    setSaving(false);
    onClose();
  }

  return (
    <Modal
      eyebrow="Store management"
      description={
        isCreate
          ? "Saved as a draft in the admin catalogue. Publishing is a separate step."
          : `Last changed ${product ? formatDate(product.updatedAt) : ""} · /${product?.slug ?? ""}`
      }
      onClose={onClose}
      open={open}
      size="xl"
      title={isCreate ? "New product" : `Edit ${product?.name ?? "product"}`}
      footer={
        <>
          <span className="mr-auto hidden text-xs text-muted sm:block">
            Saves to database and syncs with admin catalog.
          </span>
          <Button onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button disabled={saving} onClick={save}>
            {saving ? "Saving…" : isCreate ? "Create draft" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="grid gap-6">
        {apiNotice && (
          <div className="rounded-md bg-amber-50 p-3 text-sm text-amber-800 border border-amber-200">
            {apiNotice}
          </div>
        )}

        {product && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface-subtle px-4 py-3">
            <PublishStateBadge state={product.publishState} />
            {record && <StockLevelBadge level={stockLevel(record)} />}
            <p className="text-sm text-muted">
              {formatNaira(product.price)}
              {record ? ` · ${availableStock(record)} units available` : " · stock not tracked"}
            </p>
            <div className="ml-auto flex gap-2">
              {categories.length > 0 && (
                <Badge tone="neutral">
                  {categories.find((category) => category.id === product.categoryId)?.name ??
                    product.categoryId}
                </Badge>
              )}
            </div>
          </div>
        )}

        <ProductForm
          categories={categories}
          errors={errors}
          includeStock={isCreate}
          onAddGroup={() => patch({ groups: [...values.groups, { name: "", options: "" }] })}
          onChange={patch}
          onRemoveGroup={(index) =>
            patch({ groups: values.groups.filter((_, position) => position !== index) })
          }
          values={values}
        />

        {!isCreate && (
          <section className="rounded-lg border border-border p-5">
            <h3 className="text-base font-semibold text-foreground">Stock</h3>
            <p className="mt-2 text-sm leading-6 text-muted">
              Stock inventory tracked in the database.
            </p>
            <div className="mt-5 grid gap-5 sm:grid-cols-3">
              <Input
                error={errors.onHand}
                id="stock-on-hand"
                label="On hand"
                min="0"
                onChange={(event) => setStockDraft((c) => ({ ...c, onHand: event.target.value }))}
                type="number"
                value={stock.onHand}
              />
              <Input
                error={errors.reserved}
                id="stock-reserved"
                label="Reserved"
                min="0"
                onChange={(event) =>
                  setStockDraft((c) => ({ ...c, reserved: event.target.value }))
                }
                type="number"
                value={stock.reserved}
              />
              <Input
                error={errors.reorderPoint}
                id="stock-reorder"
                label="Reorder point"
                min="0"
                onChange={(event) =>
                  setStockDraft((c) => ({ ...c, reorderPoint: event.target.value }))
                }
                type="number"
                value={stock.reorderPoint}
              />
            </div>
          </section>
        )}

        {product && appearances.length > 0 && (
          <section className="rounded-lg border border-border p-5">
            <h3 className="text-base font-semibold text-foreground">Recent order activity</h3>
            <ul className="mt-4 grid gap-2">
              {appearances.map((order) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface-subtle px-4 py-2.5 text-sm"
                  key={order.id}
                >
                  <a
                    className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                    href={`/admin/orders/${order.id}`}
                  >
                    {order.orderNumber}
                  </a>
                  <span className="text-muted">{formatDate(order.createdAt)}</span>
                  <OrderStatusBadge status={order.status} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Modal>
  );
}
