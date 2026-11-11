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
  replaceProductImages,
  updateRealProduct,
  updateVariantPrices,
  type AdminProductDetail,
} from "@/services/catalogApi";
import {
  draftsFromImages,
  ProductImagesEditor,
  readyImages,
  type ProductImageDraft,
} from "@/components/admin/products/ProductImagesEditor";
import { ProductDiscountCard } from "@/components/admin/products/ProductDiscountCard";
import { ProductOptionsEditor } from "@/components/admin/products/ProductOptionsEditor";
import { useAuth } from "@/context/auth-context";

import { useNoticeToast } from "@/components/ui/Toast";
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
  const { account } = useAuth();
  const canDiscount = account?.permissions.includes("products.discount") ?? false;
  const [product, setProduct] = useState<AdminProductDetail | null>(null);
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useNoticeToast();
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);
  const [photos, setPhotos] = useState<ProductImageDraft[]>([]);
  const [savingPhotos, setSavingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState("");
  // Naira per variant id, as typed; empty means the main price.
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [savingPrices, setSavingPrices] = useState(false);
  const [priceError, setPriceError] = useState("");
  const [optionsOpen, setOptionsOpen] = useState(false);

  // Confirm a product that was just created (see ProductCreatePage).
  useEffect(() => {
    const created = new URLSearchParams(window.location.search).get("created");
    if (created === "published") setNotice("Product published. It's now in the shop.");
    if (created === "draft") setNotice("Product saved as a draft. Publish it when it's ready.");
    if (created) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const photoChoices = product?.optionGroups.map((group) => ({ group: group.name, values: group.values })) ?? [];
  const photoKey = (images: { url: string; altText: string; option?: { group: string; value: string } | null }[]) =>
    JSON.stringify(images.map((image) => [image.url, image.altText, image.option?.group ?? null, image.option?.value ?? null]));
  const savedPhotos = product ? photoKey(product.images) : "";
  const photosChanged =
    !!product &&
    (photos.some((photo) => photo.status !== "ready") || photoKey(readyImages(photos, photoChoices)) !== savedPhotos);

  const savedPrices = (record: AdminProductDetail) =>
    Object.fromEntries(
      record.variants.map((variant) => [
        variant.id,
        variant.priceOverrideKobo ? String(Number(variant.priceOverrideKobo) / 100) : "",
      ]),
    );
  const pricesChanged = !!product && JSON.stringify(savedPrices(product)) !== JSON.stringify(prices);

  async function savePrices() {
    if (!product) return;
    const base = Number(product.basePriceKobo);
    const changes: { id: string; priceKobo: string | null }[] = [];
    for (const variant of product.variants) {
      const typed = (prices[variant.id] ?? "").trim();
      if (typed && !(Number(typed) > 0)) {
        setPriceError("Enter prices above zero, or leave a box empty to use the main price.");
        return;
      }
      const kobo = typed ? Math.round(Number(typed) * 100) : null;
      changes.push({ id: variant.id, priceKobo: kobo === null || kobo === base ? null : String(kobo) });
    }
    setSavingPrices(true);
    setPriceError("");
    try {
      await updateVariantPrices(product.id, changes);
      const refreshed = await fetchAdminProductDetail(product.id);
      setProduct(refreshed);
      setPrices(savedPrices(refreshed));
      setNotice("Prices saved. Shoppers see them straight away.");
    } catch (requestError) {
      setPriceError(requestError instanceof Error ? requestError.message : "Could not save the prices.");
    } finally {
      setSavingPrices(false);
    }
  }

  async function savePhotos() {
    if (!product) return;
    if (photos.some((photo) => photo.status === "uploading")) {
      setPhotoError("Wait for the photos to finish uploading.");
      return;
    }
    setSavingPhotos(true);
    setPhotoError("");
    try {
      await replaceProductImages(product.id, readyImages(photos, photoChoices));
      const refreshed = await fetchAdminProductDetail(product.id);
      setProduct(refreshed);
      setPhotos(draftsFromImages(refreshed.images));
      setNotice("Photos saved.");
    } catch (requestError) {
      setPhotoError(requestError instanceof Error ? requestError.message : "Could not save the photos.");
    } finally {
      setSavingPhotos(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    fetchAdminProductDetail(productId)
      .then((record) => {
        if (!active) return;
        setProduct(record);
        setDraft(draftFrom(record));
        setPhotos(draftsFromImages(record.images));
        setPrices(savedPrices(record));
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
          description={loadError || "This product couldn't be found."}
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
            <p className="mt-1 text-sm text-muted">Changes show in the shop as soon as you save.</p>
          </div>
          <Badge tone={draft.publicationState === "published" ? "success" : draft.publicationState === "draft" ? "warning" : "neutral"}>
            {draft.publicationState}
          </Badge>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Input id="product-name" label="Product name" onChange={(event) => updateDraft({ name: event.target.value })} value={draft.name} required />
          <Input id="product-slug" label="Web address" onChange={(event) => updateDraft({ slug: event.target.value })} value={draft.slug} required />
          <Input id="product-brand" label="Brand (optional)" onChange={(event) => updateDraft({ brand: event.target.value })} value={draft.brand} />
          <Input id="product-price" label="Base price (NGN)" min="0" onChange={(event) => updateDraft({ priceNaira: event.target.value })} step="0.01" type="number" value={draft.priceNaira} required />
          <Select id="product-publication" label="Status" onChange={(event) => updateDraft({ publicationState: event.target.value as ProductDraft["publicationState"] })} value={draft.publicationState}>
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

      {canDiscount && (
        <ProductDiscountCard
          key={`${product.discount?.percent}-${product.discount?.endsAt}-${product.discount?.startsAt}`}
          onSaved={async (message) => {
            setProduct(await fetchAdminProductDetail(product.id));
            setNotice(message);
          }}
          product={product}
        />
      )}

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Photos</h2>
            <p className="mt-1 text-sm text-muted">
              The first photo is the main one.
            </p>
          </div>
          {photosChanged && <Badge tone="warning">Unsaved changes</Badge>}
        </div>
        <div className="mt-5">
          <ProductImagesEditor
            disabled={savingPhotos}
            images={photos}
            optionChoices={photoChoices}
            productName={product.name}
            setImages={setPhotos}
          />
          {photoChoices.length > 0 && (
            <p className="mt-3 text-xs leading-5 text-muted">
              Under each photo, choose which option it shows (for example Colour: Red). Shoppers then pick a colour
              by its photo and see that colour&apos;s photos. &quot;Every option&quot; photos show for all choices.
            </p>
          )}
        </div>
        {photoError && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {photoError}
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          {photosChanged && (
            <Button
              disabled={savingPhotos}
              onClick={() => {
                setPhotos(draftsFromImages(product.images));
                setPhotoError("");
              }}
              variant="outline"
            >
              Undo changes
            </Button>
          )}
          <Button disabled={savingPhotos || !photosChanged} onClick={() => void savePhotos()}>
            {savingPhotos ? "Saving photos..." : "Save photos"}
          </Button>
        </div>
      </Card>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Options, prices and stock</h2>
            <p className="text-sm text-muted">
              {product.optionGroups.length === 0
                ? "No options"
                : `${product.optionGroups.length} ${product.optionGroups.length === 1 ? "option" : "options"}`}{" "}
              · {product.variants.filter((variant) => variant.isActive !== false).length} on sale
            </p>
          </div>
          <Button onClick={() => setOptionsOpen(true)} variant="outline">
            Edit options
          </Button>
        </div>
        {optionsOpen && (
          <ProductOptionsEditor
            onClose={() => setOptionsOpen(false)}
            onSaved={async () => {
              const refreshed = await fetchAdminProductDetail(product.id);
              setProduct(refreshed);
              setPrices(savedPrices(refreshed));
              setPhotos(draftsFromImages(refreshed.images));
            }}
            open={optionsOpen}
            optionGroups={product.optionGroups}
            productId={product.id}
          />
        )}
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
            {
              id: "price",
              header: "Price (NGN)",
              cellClass: "tabular-nums",
              render: (variant) => (
                <input
                  aria-label={`Price for ${Object.values(variant.options).join(" / ") || variant.sku} in naira`}
                  className="min-h-9 w-28 rounded-md border border-border px-2 tabular-nums"
                  disabled={savingPrices}
                  inputMode="decimal"
                  onChange={(event) => setPrices((current) => ({ ...current, [variant.id]: event.target.value }))}
                  placeholder={String(Number(product.basePriceKobo) / 100)}
                  value={prices[variant.id] ?? ""}
                />
              ),
            },
            { id: "onHand", header: "In stock", cellClass: "tabular-nums", render: (variant) => variant.inventory.onHand },
            { id: "reserved", header: "Held for orders", cellClass: "tabular-nums", render: (variant) => variant.inventory.reserved },
            { id: "available", header: "Available", cellClass: "font-semibold tabular-nums", render: (variant) => variant.inventory.available },
            { id: "reorder", header: "Low at", cellClass: "tabular-nums", render: (variant) => variant.inventory.reorderPoint },
            { id: "state", header: "Status", render: (variant) => <div className="flex gap-2">{variant.isDefault && <Badge tone="brand">Default</Badge>}<Badge tone={variant.isActive ? "success" : "neutral"}>{variant.isActive ? "Active" : "Inactive"}</Badge></div> },
          ]}
          rowKey={(variant) => variant.id}
          rows={product.variants.filter((variant) => variant.isActive !== false)}
        />
        <div className="flex flex-wrap items-center justify-end gap-3">
          <p className="mr-auto text-xs text-muted">
            An empty price box sells at the main price ({formatNaira(Number(product.basePriceKobo) / 100)}).
            {product.variants.some((variant) => variant.isActive === false) &&
              ` ${product.variants.filter((variant) => variant.isActive === false).length} switched-off combinations are hidden here and kept for past orders.`}
          </p>
          {priceError && <p className="text-sm text-danger" role="alert">{priceError}</p>}
          {pricesChanged && (
            <Button disabled={savingPrices} onClick={() => setPrices(savedPrices(product))} variant="outline">
              Undo
            </Button>
          )}
          <Button disabled={savingPrices || !pricesChanged} onClick={() => void savePrices()}>
            {savingPrices ? "Saving prices..." : "Save prices"}
          </Button>
        </div>
      </section>

      <div className="flex justify-end">
        <Link className="text-sm font-semibold text-brand-copper underline" href="/admin/inventory">
          Manage stock in inventory
        </Link>
      </div>
    </div>
  );
}
