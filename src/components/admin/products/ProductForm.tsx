"use client";

import { type Dispatch, type SetStateAction } from "react";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { type ProductImageDraft } from "@/components/admin/products/ProductImagesEditor";
import { PhotoStockEditor } from "@/components/admin/products/PhotoStockEditor";
import { buildStockGrid } from "@/lib/photo-stock";

export type ProductFormValues = {
  name: string;
  brand: string;
  description: string;
  categoryId: string;
  price: string;
  /** What one item costs the shop, in naira (Super Admin only; empty: not set yet). */
  costPrice: string;
  groups: { name: string; options: string }[];
  /** Naira per variant, keyed by its label ("S / Red"); empty uses the main price. */
  variantPrices: Record<string, string>;
  onHand: string;
  reorderPoint: string;
};

export type ProductFormErrors = Partial<Record<keyof ProductFormValues | "images", string>>;

/** What each photo can be linked to: every option group and its choices. */
export function photoOptionChoices(values: ProductFormValues) {
  return parseVariantGroups(values).map((group) => ({ group: group.name, values: [...new Set(group.options)] }));
}

type ProductFormProps = {
  values: ProductFormValues;
  errors: ProductFormErrors;
  categories: { id: string; name: string }[];
  includeStock: boolean;
  onChange: (patch: Partial<ProductFormValues>) => void;
  onAddGroup: () => void;
  onRemoveGroup: (index: number) => void;
  images: ProductImageDraft[];
  setImages: Dispatch<SetStateAction<ProductImageDraft[]>>;
  sizes: string[];
  setSizes: (sizes: string[]) => void;
  disabled?: boolean;
  /** Show the cost price field (Super Admin, when adding a product). */
  showCost?: boolean;
};

export const emptyProductForm: ProductFormValues = {
  name: "",
  brand: "",
  description: "",
  categoryId: "",
  price: "",
  costPrice: "",
  groups: [],
  variantPrices: {},
  onHand: "0",
  reorderPoint: "10",
};

export function validateProductForm(
  values: ProductFormValues,
  includeStock: boolean,
  images: ProductImageDraft[] = [],
  sizes: string[] = [],
  /** The Super Admin must give the cost price, so profit is never missing. */
  requireCost = false,
): ProductFormErrors {
  const errors: ProductFormErrors = {};
  const price = Number(values.price);

  if (!values.name.trim()) errors.name = "Give the product a name.";
  if (!values.categoryId) errors.categoryId = "Choose a category.";
  if (!Number.isFinite(price) || price <= 0) errors.price = "Enter a price above zero.";
  const cost = values.costPrice.trim();
  if (requireCost && !cost) errors.costPrice = "Enter what one item costs you. It's needed to work out your profit.";
  else if (cost && !(Number(cost.replace(/,/g, "")) > 0)) errors.costPrice = "Enter what one item costs you: an amount above zero.";
  const badVariantPrice = previewVariants(values).find((label) => {
    const typed = values.variantPrices[label]?.trim();
    return typed !== undefined && typed !== "" && !(Number(typed) > 0);
  });
  if (badVariantPrice) errors.variantPrices = `Check the price for ${badVariantPrice}: enter an amount above zero, or leave it empty.`;
  if (images.some((image) => image.status === "uploading")) {
    errors.images = "Wait for the photos to finish uploading.";
  } else if (images.some((image) => image.status === "error")) {
    errors.images = "Remove the photos that failed to upload, or add them again.";
  } else {
    const ready = images.filter((image) => image.status === "ready");
    if (ready.length === 0) {
      errors.images = "Add at least one photo. Its card is where you enter the stock.";
    } else {
      const { problem } = buildStockGrid(
        ready.map((image) => ({ id: image.id, details: image.details ?? { colour: "", note: "", price: "", units: {} } })),
        sizes,
        values.price,
      );
      if (problem) errors.images = problem;
    }
  }

  if (includeStock) {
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

/** The variant names the current options will create, e.g. "M / Black". */
export function previewVariants(values: ProductFormValues): string[] {
  return parseVariantGroups(values).reduce<string[]>(
    (all, group) =>
      all.flatMap((prefix) =>
        [...new Set(group.options)].map((option) => (prefix ? `${prefix} / ${option}` : option)),
      ),
    [""],
  ).filter(Boolean);
}

function FormSection({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border pt-6 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {hint && <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{hint}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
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
  images,
  setImages,
  sizes,
  setSizes,
  disabled = false,
  showCost = false,
}: ProductFormProps) {
  const priceNumber = Number(values.price);
  const costNumber = Number(values.costPrice);
  const margin =
    showCost && values.costPrice.trim() && priceNumber > 0 && costNumber >= 0
      ? Math.round(((priceNumber - costNumber) / priceNumber) * 100)
      : null;

  return (
    <div className="grid gap-6">
      <FormSection title="Details" hint="Name, category, price and a short description.">
        <div className="grid gap-5 md:grid-cols-2">
          <Input
            error={errors.name}
            id="product-name"
            label="Name"
            onChange={(event) => onChange({ name: event.target.value })}
            placeholder="e.g. Leather tote bag"
            required
            value={values.name}
          />
          <Input
            id="product-brand"
            label="Brand (optional)"
            onChange={(event) => onChange({ brand: event.target.value })}
            value={values.brand}
          />
          <div className="grid gap-1">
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
            {errors.categoryId && <p className="text-sm text-danger">{errors.categoryId}</p>}
          </div>
          <Input
            error={errors.price}
            id="product-price"
            inputMode="decimal"
            label="Main price (NGN)"
            min="0"
            onChange={(event) => onChange({ price: event.target.value })}
            placeholder="e.g. 20000"
            required
            step="any"
            type="number"
            value={values.price}
          />
          {showCost && (
            <div className="grid gap-1">
              <Input
                error={errors.costPrice}
                id="product-cost"
                inputMode="decimal"
                label="Cost price (NGN, only you see this)"
                min="0"
                onChange={(event) => onChange({ costPrice: event.target.value })}
                placeholder="What one item costs you"
                required
                step="any"
                type="number"
                value={values.costPrice}
              />
              <p className="text-xs text-muted">
                {margin === null
                  ? "Needed to work out your profit. You can set a different cost for one colour later on the product page."
                  : `Profit per item: NGN ${(priceNumber - costNumber).toLocaleString("en-NG")} (${margin}% margin).`}
              </p>
            </div>
          )}
          <div className="md:col-span-2">
            <Textarea
              id="product-description"
              label="Description"
              onChange={(event) => onChange({ description: event.target.value })}
              placeholder="Material, size, fit, care instructions..."
              value={values.description}
            />
          </div>
        </div>
      </FormSection>

      <FormSection
        title="Photos, colours, sizes and stock"
        hint="Add a photo for each colour or style. Under each photo, name its colour and enter how many you have of each size. The first photo sells at the main price; other colours can have their own price. Photos without a colour name show for every colour."
      >
        <PhotoStockEditor
          disabled={disabled}
          images={images}
          mainPrice={values.price}
          productName={values.name.trim()}
          setImages={setImages}
          setSizes={setSizes}
          sizes={sizes}
        />
        {errors.images && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {errors.images}
          </p>
        )}
      </FormSection>

      {includeStock && (
        <FormSection title="Low stock warning" hint="We'll flag a colour or size in Inventory when it falls to this many.">
          <div className="max-w-xs">
            <Input
              error={errors.reorderPoint}
              id="product-reorder"
              label="Warn me when stock falls to"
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
