"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import {
  ProductForm,
  emptyProductForm,
  parseVariantGroups,
  validateProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from "@/components/admin/products/ProductForm";
import { useAdminState } from "@/context/AdminState";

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

export function NewProductPage() {
  const { categories, createProduct } = useAdminState();
  const router = useRouter();
  const [values, setValues] = useState<ProductFormValues>(emptyProductForm);
  const [errors, setErrors] = useState<ProductFormErrors>({});

  function patch(next: Partial<ProductFormValues>) {
    setValues((current) => ({ ...current, ...next }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = validateProductForm(values, true);
    setErrors(found);

    if (Object.keys(found).length > 0) {
      document.getElementById(FIELD_IDS[Object.keys(found)[0] as keyof ProductFormErrors])
        ?.focus();
      return;
    }

    const created = createProduct({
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

    router.push(`/admin/products/${created.id}`);
  }

  return (
    <form className="mx-auto grid w-full max-w-[var(--content-width)] gap-8" onSubmit={submit}>
      <PageHeading
        eyebrow="Store management"
        title="New product"
        description="Saved as a draft. Publish it when the details are ready for the storefront."
        action={
          <Button onClick={() => router.push("/admin/products")} variant="outline">
            Back to products
          </Button>
        }
      />

      <DataNotice tone="warning">
        This creates a record in the admin catalogue for this session. It does not add a product
        to the checked-in storefront data.
      </DataNotice>

      <ProductForm
        categories={categories}
        errors={errors}
        includeStock
        onAddGroup={() => patch({ groups: [...values.groups, { name: "", options: "" }] })}
        onChange={patch}
        onRemoveGroup={(index) =>
          patch({ groups: values.groups.filter((_, position) => position !== index) })
        }
        values={values}
      />

      <Card>
        <div className="flex flex-wrap gap-3">
          <Button type="submit">Save as draft</Button>
          <Button onClick={() => router.push("/admin/products")} variant="outline">
            Cancel
          </Button>
        </div>
      </Card>
    </form>
  );
}
