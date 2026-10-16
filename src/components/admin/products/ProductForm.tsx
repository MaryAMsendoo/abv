"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { ADMIN_STOREFRONT_ASSETS } from "@/data/admin/catalog";
import type { AdminProductRecord } from "@/data/admin/types";

export type ProductFormValues = {
  name: string;
  description: string;
  categoryId: string;
  price: string;
  compareAtPrice: string;
  image: string;
  imageAlt: string;
  groups: { name: string; options: string }[];
  onHand: string;
  reorderPoint: string;
};

export type ProductFormErrors = Partial<Record<keyof ProductFormValues, string>>;

type ProductFormProps = {
  values: ProductFormValues;
  errors: ProductFormErrors;
  categories: { id: string; name: string }[];
  includeStock: boolean;
  onChange: (patch: Partial<ProductFormValues>) => void;
  onAddGroup: () => void;
  onRemoveGroup: (index: number) => void;
};

export const emptyProductForm: ProductFormValues = {
  name: "",
  description: "",
  categoryId: "",
  price: "",
  compareAtPrice: "",
  image: ADMIN_STOREFRONT_ASSETS[0].src,
  imageAlt: "",
  groups: [],
  onHand: "0",
  reorderPoint: "10",
};

export function productToFormValues(
  product: AdminProductRecord,
  stock?: { onHand: number; reorderPoint: number },
): ProductFormValues {
  return {
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    price: String(product.price),
    compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : "",
    image: product.image,
    imageAlt: product.imageAlt,
    groups: product.variants.map((group) => ({
      name: group.name,
      options: group.options.join(", "),
    })),
    onHand: String(stock?.onHand ?? 0),
    reorderPoint: String(stock?.reorderPoint ?? 10),
  };
}

export function validateProductForm(
  values: ProductFormValues,
  includeStock: boolean,
): ProductFormErrors {
  const errors: ProductFormErrors = {};
  const price = Number(values.price);
  const compareAt = values.compareAtPrice ? Number(values.compareAtPrice) : undefined;

  if (!values.name.trim()) errors.name = "Give the product a name.";
  if (!values.description.trim()) errors.description = "Add a short description.";
  if (!values.categoryId) errors.categoryId = "Choose a category.";
  if (!Number.isFinite(price) || price <= 0) errors.price = "Enter a price above zero.";
  if (compareAt !== undefined && (!Number.isFinite(compareAt) || compareAt <= price)) {
    errors.compareAtPrice = "The compare-at price must be higher than the price.";
  }
  if (!values.imageAlt.trim()) errors.imageAlt = "Describe the image for screen readers.";

  if (includeStock) {
    if (!Number.isInteger(Number(values.onHand)) || Number(values.onHand) < 0) {
      errors.onHand = "Stock on hand must be zero or more.";
    }
    if (!Number.isInteger(Number(values.reorderPoint)) || Number(values.reorderPoint) < 0) {
      errors.reorderPoint = "The reorder point must be zero or more.";
    }
  }

  return errors;
}

export function parseVariantGroups(values: ProductFormValues) {
  return values.groups
    .map((group) => ({
      name: group.name.trim(),
      options: group.options
        .split(",")
        .map((option) => option.trim())
        .filter(Boolean),
    }))
    .filter((group) => group.name && group.options.length > 0);
}

function FormSection({ children }: { children: React.ReactNode }) {
  return (
    <section className="border-t border-border pt-6 first:border-t-0 first:pt-0">
      {children}
    </section>
  );
}

export function ProductForm({
  values,
  errors,
  categories,
  includeStock,
  onChange,
  onAddGroup,
  onRemoveGroup,
}: ProductFormProps) {
  const [optionHelpOpen, setOptionHelpOpen] = useState(false);

  return (
    <div className="grid gap-6">
      <FormSection>
        <h3 className="text-base font-semibold text-foreground">Details</h3>
        <div className="mt-5 grid gap-5">
          <Input
            error={errors.name}
            id="product-name"
            label="Name"
            onChange={(event) => onChange({ name: event.target.value })}
            required
            value={values.name}
          />
          <Textarea
            id="product-description"
            label="Description"
            onChange={(event) => onChange({ description: event.target.value })}
            required
            value={values.description}
          />
          {errors.description && (
            <p className="-mt-3 text-sm text-danger">{errors.description}</p>
          )}
          <Select
            id="product-category"
            label="Category"
            onChange={(event) => onChange({ categoryId: event.target.value })}
            required
            value={values.categoryId}
          >
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          {errors.categoryId && (
            <p className="-mt-3 text-sm text-danger">{errors.categoryId}</p>
          )}
        </div>
      </FormSection>

      <FormSection>
        <h3 className="text-base font-semibold text-foreground">Pricing</h3>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Input
            error={errors.price}
            id="product-price"
            label="Price (NGN)"
            min="0"
            onChange={(event) => onChange({ price: event.target.value })}
            required
            step="5"
            type="number"
            value={values.price}
          />
          <Input
            error={errors.compareAtPrice}
            id="product-compare"
            label="Compare-at price (NGN)"
            min="0"
            onChange={(event) => onChange({ compareAtPrice: event.target.value })}
            step="5"
            type="number"
            value={values.compareAtPrice}
          />
        </div>
      </FormSection>

      <FormSection>
        <h3 className="text-base font-semibold text-foreground">Imagery</h3>
        <div className="mt-5 grid gap-5">
          <Select
            id="product-image"
            label="Brand asset"
            onChange={(event) => onChange({ image: event.target.value })}
            value={values.image}
          >
            {ADMIN_STOREFRONT_ASSETS.map((asset) => (
              <option key={asset.src} value={asset.src}>
                {asset.label}
              </option>
            ))}
          </Select>
          <Input
            error={errors.imageAlt}
            id="product-image-alt"
            label="Alt text"
            onChange={(event) => onChange({ imageAlt: event.target.value })}
            required
            value={values.imageAlt}
          />
          <div className="flex items-center gap-4 rounded-md border border-border bg-surface-subtle p-4">
            <img
              alt=""
              className="size-16 shrink-0 rounded-md border border-border bg-white object-contain"
              src={values.image}
            />
            <p className="text-sm text-muted">
              Assets come from the checked-in brand library. Uploads are not part of this
              prototype.
            </p>
          </div>
        </div>
      </FormSection>

      <FormSection>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-foreground">Variants</h3>
          <Button onClick={onAddGroup} variant="outline">
            Add option group
          </Button>
        </div>
        <button
          className="mt-2 text-left text-sm text-muted underline underline-offset-4 hover:text-foreground"
          onClick={() => setOptionHelpOpen((open) => !open)}
          type="button"
        >
          {optionHelpOpen ? "Hide" : "How do options work?"}
        </button>
        {optionHelpOpen && (
          <p className="mt-2 rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm leading-6 text-muted">
            Separate each option with a comma, for example <strong>Forest green, Charcoal</strong>.
            Groups left without a name or with no options are dropped when you save.
          </p>
        )}
        <div className="mt-5 grid gap-5">
          {values.groups.length === 0 && (
            <p className="text-sm text-muted">
              This product has no option groups. Customers see it as a single item.
            </p>
          )}
          {values.groups.map((group, index) => (
            <div className="grid gap-4 rounded-md border border-border p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end" key={index}>
              <Input
                id={`variant-name-${index}`}
                label="Group name"
                onChange={(event) =>
                  onChange({
                    groups: values.groups.map((entry, position) =>
                      position === index
                        ? { ...entry, name: event.target.value }
                        : entry,
                    ),
                  })
                }
                placeholder="Colour"
                value={group.name}
              />
              <Input
                id={`variant-options-${index}`}
                label="Options, comma separated"
                onChange={(event) =>
                  onChange({
                    groups: values.groups.map((entry, position) =>
                      position === index
                        ? { ...entry, options: event.target.value }
                        : entry,
                    ),
                  })
                }
                placeholder="Forest green, Charcoal"
                value={group.options}
              />
              <button
                aria-label={`Remove the ${group.name || `option group ${index + 1}`}`}
                className="min-h-11 rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:bg-surface"
                onClick={() => onRemoveGroup(index)}
                type="button"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </FormSection>

      {includeStock && (
        <FormSection>
          <h3 className="text-base font-semibold text-foreground">Opening stock</h3>
          <p className="mt-2 text-sm leading-6 text-muted">
            Stock is tracked in the admin records only. The storefront does not read these
            numbers yet, so this will not block a customer from ordering.
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Input
              error={errors.onHand}
              id="product-on-hand"
              label="Units on hand"
              min="0"
              onChange={(event) => onChange({ onHand: event.target.value })}
              type="number"
              value={values.onHand}
            />
            <Input
              error={errors.reorderPoint}
              id="product-reorder"
              label="Reorder point"
              min="0"
              onChange={(event) => onChange({ reorderPoint: event.target.value })}
              type="number"
              value={values.reorderPoint}
            />
          </div>
        </FormSection>
      )}
    </div>
  );
}
