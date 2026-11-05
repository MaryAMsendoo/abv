"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import {
  emptyProductForm,
  parseVariantGroups,
  ProductForm,
  validateProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from "@/components/admin/products/ProductForm";
import { createRealProduct, listRealCategories, type RealCategory } from "@/services/catalogApi";

export function ProductCreatePage() {
  const router = useRouter();
  const [categories, setCategories] = useState<RealCategory[]>([]);
  const [values, setValues] = useState<ProductFormValues>(emptyProductForm);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateProductForm(values, true);
    if (!values.categoryId) found.categoryId = "Choose a category.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setError("");
    try {
      const created = await createRealProduct({
        name: values.name,
        brand: values.brand,
        description: values.description,
        categoryId: values.categoryId,
        price: values.price,
        image: values.image,
        imageAlt: values.imageAlt,
        groups: parseVariantGroups(values),
        onHand: values.onHand,
        reorderPoint: values.reorderPoint,
        publicationState: "draft",
      });
      router.push(`/admin/products/${created.product.id}`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The product could not be created.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Create product"
        description="Create a product in the live catalog. It will be saved as a draft until you publish it."
        action={<ButtonLink href="/admin/products" variant="outline">Back to products</ButtonLink>}
      />
      <DataNotice>
        Product details, uploaded imagery, variants, and opening stock are saved through the backend.
        Later stock changes should be recorded from Inventory.
      </DataNotice>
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
          <form className="grid gap-6" onSubmit={(event) => void submit(event)}>
            <ProductForm
              categories={categories.map(({ id, name, isVisible }) => ({
                id,
                name: isVisible ? name : `${name} (hidden)`,
              }))}
              errors={errors}
              includeStock
              onAddGroup={() => patch({ groups: [...values.groups, { name: "", options: "" }] })}
              onChange={patch}
              onRemoveGroup={(index) => patch({ groups: values.groups.filter((_, position) => position !== index) })}
              values={values}
            />
            <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
              <ButtonLink href="/admin/products" variant="outline">Cancel</ButtonLink>
              <Button disabled={saving} type="submit" variant="secondary">
                {saving ? "Creating product…" : "Create draft product"}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
