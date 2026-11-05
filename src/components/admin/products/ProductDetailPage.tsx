"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/admin/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import {
  fetchAdminProductDetail,
  updateRealProduct,
  type AdminProductDetail,
} from "@/services/catalogApi";

type ProductDraft = {
  name: string;
  slug: string;
  description: string;
  brand: string;
  priceNaira: string;
  publicationState: AdminProductDetail["publicationState"];
  isFeatured: boolean;
  isNew: boolean;
};

function draftFrom(product: AdminProductDetail): ProductDraft {
  return {
    name: product.name,
    slug: product.slug,
    description: product.description,
    brand: product.brand ?? "",
    priceNaira: String(Number(product.basePriceKobo) / 100),
    publicationState: product.publicationState,
    isFeatured: product.isFeatured,
    isNew: product.isNew,
  };
}

export function ProductDetailPage({ productId }: { productId: string }) {
  const [product, setProduct] = useState<AdminProductDetail | null>(null);
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    fetchAdminProductDetail(productId)
      .then((record) => {
        if (!active) return;
        setProduct(record);
        setDraft(draftFrom(record));
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setProduct(null);
        setDraft(null);
        setLoadError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load this product.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId, retry]);

  function updateDraft(patch: Partial<ProductDraft>) {
    setDraft((current) => current ? { ...current, ...patch } : current);
  }

  async function saveProduct() {
    if (!product || !draft) return;
    const price = Number(draft.priceNaira);
    if (!draft.name.trim() || !draft.slug.trim() || !Number.isFinite(price) || price < 0) {
      setSaveError("Enter a product name, valid slug, and a non-negative price.");
      return;
    }

    setSaving(true);
    setSaveError("");
    setNotice("");
    try {
      const updated = await updateRealProduct(product.id, {
        name: draft.name.trim(),
        slug: draft.slug.trim(),
        description: draft.description.trim(),
        brand: draft.brand.trim() || null,
        basePriceKobo: String(Math.round(price * 100)),
        publicationState: draft.publicationState,
        isFeatured: draft.isFeatured,
        isNew: draft.isNew,
      });
      const refreshed = await fetchAdminProductDetail(product.id);
      setProduct(refreshed);
      setDraft(draftFrom(refreshed));
      setNotice(`Saved changes to ${updated.name}.`);
    } catch (requestError) {
      setSaveError(
        requestError instanceof Error
          ? requestError.message
          : "Could not save product changes.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="py-12 text-center text-sm text-muted" role="status">Loading product details...</p>;
  }

  if (!product || !draft) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
        <PageHeading eyebrow="Store management" title="Product" />
        <EmptyState
          action={
            loadError.toLowerCase().includes("not found") ? (
              <ButtonLink href="/admin/products" variant="outline">Back to products</ButtonLink>
            ) : (
              <Button onClick={() => setRetry((current) => current + 1)} variant="outline">Try again</Button>
            )
          }
          description={loadError || "No product record is available."}
          title={loadError.toLowerCase().includes("not found") ? "Product not found" : "Product unavailable"}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description={`Last updated ${formatDateTime(product.updatedAt)} · ${product.categoryName}`}
        eyebrow="Store management"
        title={product.name}
        action={<ButtonLink href="/admin/products" variant="outline">Back to products</ButtonLink>}
      />

      {notice && <p className="rounded-md border border-success/30 bg-success/5 p-3 text-sm text-foreground" role="status">{notice}</p>}
      {saveError && <p className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">{saveError}</p>}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Product details</h2>
            <p className="mt-1 text-sm text-muted">Changes are saved to the production catalog.</p>
          </div>
          <Badge tone={draft.publicationState === "published" ? "success" : draft.publicationState === "draft" ? "warning" : "neutral"}>
            {draft.publicationState}
          </Badge>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Input id="product-name" label="Product name" onChange={(event) => updateDraft({ name: event.target.value })} value={draft.name} required />
          <Input id="product-slug" label="Slug" onChange={(event) => updateDraft({ slug: event.target.value })} value={draft.slug} required />
          <Input id="product-brand" label="Brand (optional)" onChange={(event) => updateDraft({ brand: event.target.value })} value={draft.brand} />
          <Input id="product-price" label="Base price (NGN)" min="0" onChange={(event) => updateDraft({ priceNaira: event.target.value })} step="0.01" type="number" value={draft.priceNaira} required />
          <Select id="product-publication" label="Publication state" onChange={(event) => updateDraft({ publicationState: event.target.value as ProductDraft["publicationState"] })} value={draft.publicationState}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </Select>
          <div className="flex flex-wrap gap-5 self-end pb-3">
            <label className="inline-flex items-center gap-2 text-sm text-foreground">
              <input checked={draft.isFeatured} onChange={(event) => updateDraft({ isFeatured: event.target.checked })} type="checkbox" />
              Featured
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-foreground">
              <input checked={draft.isNew} onChange={(event) => updateDraft({ isNew: event.target.checked })} type="checkbox" />
              New arrival
            </label>
          </div>
          <div className="md:col-span-2">
            <Textarea id="product-description" label="Description" onChange={(event) => updateDraft({ description: event.target.value })} value={draft.description} />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <Button disabled={saving} onClick={() => void saveProduct()}>
            {saving ? "Saving..." : "Save product"}
          </Button>
        </div>
      </Card>

      <section className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Product images</h2>
          <p className="text-sm text-muted">{product.images.length} images in display order.</p>
        </div>
        {product.images.length === 0 ? (
          <p className="rounded-lg border border-border bg-white p-5 text-sm text-muted">No images are attached to this product.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {product.images.map((image) => (
              <Card className="overflow-hidden" key={image.id} padded={false}>
                <img alt={image.altText} className="aspect-square w-full bg-surface object-contain p-3" src={image.url} />
                <div className="grid gap-2 p-4">
                  <p className="text-sm text-foreground">{image.altText || "No alt text"}</p>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted">
                    <span>Position {image.displayOrder + 1}</span>
                    {image.isPrimary && <Badge tone="brand">Primary</Badge>}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Options and variants</h2>
          <p className="text-sm text-muted">{product.optionGroups.length} option groups · {product.variants.length} sellable variants.</p>
        </div>
        {product.optionGroups.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {product.optionGroups.map((group) => (
              <Card key={group.id}>
                <h3 className="font-semibold text-foreground">{group.name}</h3>
                <p className="mt-2 text-sm text-muted">{group.values.join(", ")}</p>
              </Card>
            ))}
          </div>
        )}
        <DataTable
          caption="Product variant details and stock context"
          columns={[
            { id: "sku", header: "SKU", render: (variant) => <span className="font-mono text-xs">{variant.sku}</span> },
            { id: "options", header: "Options", render: (variant) => Object.entries(variant.options).map(([key, value]) => `${key}: ${value}`).join(", ") || "Default" },
            { id: "price", header: "Price", cellClass: "tabular-nums", render: (variant) => variant.priceOverrideKobo ? formatNaira(Number(variant.priceOverrideKobo) / 100) : formatNaira(Number(product.basePriceKobo) / 100) },
            { id: "onHand", header: "On hand", cellClass: "tabular-nums", render: (variant) => variant.inventory.onHand },
            { id: "reserved", header: "Reserved", cellClass: "tabular-nums", render: (variant) => variant.inventory.reserved },
            { id: "available", header: "Available", cellClass: "font-semibold tabular-nums", render: (variant) => variant.inventory.available },
            { id: "reorder", header: "Reorder point", cellClass: "tabular-nums", render: (variant) => variant.inventory.reorderPoint },
            { id: "state", header: "Variant state", render: (variant) => <div className="flex gap-2">{variant.isDefault && <Badge tone="brand">Default</Badge>}<Badge tone={variant.isActive ? "success" : "neutral"}>{variant.isActive ? "Active" : "Inactive"}</Badge></div> },
          ]}
          rowKey={(variant) => variant.id}
          rows={product.variants}
        />
      </section>

      <div className="flex justify-end">
        <Link className="text-sm font-semibold text-brand-copper underline" href="/admin/inventory">
          Manage stock in inventory
        </Link>
      </div>
    </div>
  );
}
