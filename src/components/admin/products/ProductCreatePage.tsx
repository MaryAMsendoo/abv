"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import {
  emptyProductForm,
  parseVariantGroups,
  photoOptionChoices,
  ProductForm,
  validateProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from "@/components/admin/products/ProductForm";
import {
  readyImages,
  type ProductImageDraft,
} from "@/components/admin/products/ProductImagesEditor";
import {
  createRealProduct,
  listRealCategories,
  replaceProductImages,
  saveProductStockGrid,
  updateRealProduct,
  type RealCategory,
} from "@/services/catalogApi";
import { buildStockGrid, emptyPhotoDetails } from "@/lib/photo-stock";
import { useAuth } from "@/context/auth-context";
import { nairaToKobo, saveProductCosts } from "@/services/storeSalesApi";

const FIELD_IDS: Record<string, string> = {
  name: "product-name",
  categoryId: "product-category",
  price: "product-price",
  costPrice: "product-cost",
  images: "product-images-input",
  onHand: "product-on-hand",
  reorderPoint: "product-reorder",
};

/** Scrolls to the first field with a problem and focuses it if it can. */
function showFirstError(field: string | undefined) {
  const element = field ? document.getElementById(FIELD_IDS[field] ?? "") : null;
  element?.closest("section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  element?.focus({ preventScroll: true });
}

export function ProductCreatePage() {
  const router = useRouter();
  const { account } = useAuth();
  // Cost prices are the Super Admin's only (costs.view).
  const canSeeCosts = account?.permissions.includes("costs.view") ?? false;
  const [categories, setCategories] = useState<RealCategory[]>([]);
  const [values, setValues] = useState<ProductFormValues>(emptyProductForm);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [images, setImages] = useState<ProductImageDraft[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<"draft" | "published" | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    listRealCategories()
      .then((result) => {
        if (active) setCategories(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Categories could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  function patch(next: Partial<ProductFormValues>) {
    setValues((current) => ({ ...current, ...next }));
  }

  async function submit(publicationState: "draft" | "published") {
    const found = validateProductForm(values, true, images, sizes, canSeeCosts);
    setErrors(found);
    if (Object.keys(found).length) {
      showFirstError(Object.keys(found)[0]);
      return;
    }

    setSaving(publicationState);
    setError("");
    try {
      const ready = images.filter((image) => image.status === "ready");
      const built = buildStockGrid(
        ready.map((image) => ({ id: image.id, details: image.details ?? emptyPhotoDetails() })),
        sizes,
        values.price,
      );
      // A product needs at least one photo for the photo cards; without one, it's a single item.
      const grid = built.grid ?? { colours: [], sizes: [], units: [{ colour: null, size: null, onHand: 0 }] };

      // 1. The product as a draft, with its photos.
      const created = await createRealProduct({
        name: values.name,
        brand: values.brand,
        description: values.description,
        categoryId: values.categoryId,
        price: values.price,
        images: readyImages(images),
        groups: [],
        variantPrices: {},
        onHand: "0",
        reorderPoint: values.reorderPoint,
        publicationState: "draft",
      });
      const productId = created.product.id;
      try {
        // 2. Colours, sizes, prices, notes and stock.
        await saveProductStockGrid(productId, grid);
        // 2b. What one item costs the shop, for profit (Super Admin only).
        const costKobo = canSeeCosts ? nairaToKobo(values.costPrice) : null;
        if (costKobo !== null) await saveProductCosts(productId, { costPriceKobo: costKobo, variants: [] });
        // 3. Each photo linked to its colour.
        if (grid.colours.length > 0) {
          await replaceProductImages(
            productId,
            ready.map((image) => {
              const name = image.details?.colour.trim().toLocaleLowerCase();
              const colour = grid.colours.find((entry) => entry.name.toLocaleLowerCase() === name);
              return {
                url: image.url,
                altText: image.altText.trim(),
                option: colour ? { group: "Colour", value: colour.name } : null,
              };
            }),
          );
        }
        // 4. Live, if asked.
        if (publicationState === "published") await updateRealProduct(productId, { publicationState: "published" });
      } catch (finishError) {
        router.push(`/admin/products/${productId}?created=incomplete`);
        throw finishError;
      }
      router.push(`/admin/products/${productId}?created=${publicationState}`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The product could not be created.",
      );
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Create product"
        description="Save as a draft to finish later, or publish it to the shop now."
        action={<ButtonLink href="/admin/products" variant="outline">Back to products</ButtonLink>}
      />
      {error && (
        <p className="rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <Card><p aria-live="polite" className="text-sm text-muted">Loading categories…</p></Card>
      ) : error && categories.length === 0 ? (
        <EmptyState
          action={<Button onClick={() => { setError(""); setLoading(true); setRetry((current) => current + 1); }}>Retry</Button>}
          description={error}
          title="Categories unavailable"
        />
      ) : categories.length === 0 ? (
        <EmptyState
          action={<ButtonLink href="/admin/categories">Manage categories</ButtonLink>}
          description="Create a category before adding products to the storefront."
          title="No categories yet"
        />
      ) : (
        <Card>
          <form
            className="grid gap-6"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void submit("draft");
            }}
          >
            <ProductForm
              categories={categories.map(({ id, name, isVisible }) => ({
                id,
                name: isVisible ? name : `${name} (hidden)`,
              }))}
              disabled={saving !== null}
              errors={errors}
              images={images}
              includeStock
              setImages={setImages}
              showCost={canSeeCosts}
              setSizes={setSizes}
              sizes={sizes}
              onAddGroup={() => patch({ groups: [...values.groups, { name: "", options: "" }] })}
              onChange={patch}
              onRemoveGroup={(index) => patch({ groups: values.groups.filter((_, position) => position !== index) })}
              values={values}
            />
            <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center justify-end gap-3 border-t border-border bg-white px-1 pb-1 pt-5">
              {Object.keys(errors).length > 0 && (
                <p className="mr-auto text-sm text-danger" role="alert">
                  Check the highlighted fields above.
                </p>
              )}
              <ButtonLink href="/admin/products" variant="outline">Cancel</ButtonLink>
              <Button disabled={saving !== null} type="submit" variant="outline">
                {saving === "draft" ? "Saving draft..." : "Save as draft"}
              </Button>
              <Button disabled={saving !== null} onClick={() => void submit("published")} type="button">
                {saving === "published" ? "Publishing..." : "Save and publish"}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
