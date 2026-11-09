"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import {
  ProductImagesEditor,
  type ProductImageDraft,
} from "@/components/admin/products/ProductImagesEditor";

export type ProductFormValues = {
  name: string;
  brand: string;
  description: string;
  categoryId: string;
  price: string;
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
  disabled?: boolean;
};

export const emptyProductForm: ProductFormValues = {
  name: "",
  brand: "",
  description: "",
  categoryId: "",
  price: "",
  groups: [],
  variantPrices: {},
  onHand: "0",
  reorderPoint: "10",
};

export function validateProductForm(
  values: ProductFormValues,
  includeStock: boolean,
  images: ProductImageDraft[] = [],
): ProductFormErrors {
  const errors: ProductFormErrors = {};
  const price = Number(values.price);

  if (!values.name.trim()) errors.name = "Give the product a name.";
  if (!values.categoryId) errors.categoryId = "Choose a category.";
  if (!Number.isFinite(price) || price <= 0) errors.price = "Enter a price above zero.";
  const badVariantPrice = previewVariants(values).find((label) => {
    const typed = values.variantPrices[label]?.trim();
    return typed !== undefined && typed !== "" && !(Number(typed) > 0);
  });
  if (badVariantPrice) errors.variantPrices = `Check the price for ${badVariantPrice}: enter an amount above zero, or leave it empty.`;
  if (images.some((image) => image.status === "uploading")) {
    errors.images = "Wait for the photos to finish uploading.";
  } else if (images.some((image) => image.status === "error")) {
    errors.images = "Remove the photos that failed to upload, or add them again.";
  }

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
  disabled = false,
}: ProductFormProps) {
  const [optionHelpOpen, setOptionHelpOpen] = useState(false);
  const variants = previewVariants(values);

  return (
    <div className="grid gap-6">
      <FormSection title="Details" hint="What shoppers see first: the name, category and a short description.">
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
            label="Price (NGN)"
            min="0"
            onChange={(event) => onChange({ price: event.target.value })}
            placeholder="e.g. 20000"
            required
            step="any"
            type="number"
            value={values.price}
          />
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
        title="Photos"
        hint="Add photos from different angles. Shoppers can browse them all on the product page."
      >
        <ProductImagesEditor
          disabled={disabled}
          images={images}
          optionChoices={photoOptionChoices(values)}
          productName={values.name.trim()}
          setImages={setImages}
        />
        {photoOptionChoices(values).length > 0 && (
          <p className="mt-3 text-xs leading-5 text-muted">
            Under each photo, choose which option it shows (for example <strong>Colour: Red</strong>). On the
            product page, shoppers pick a colour by its photo, and the gallery shows that colour&apos;s photos.
            Photos left on &quot;Every option&quot; show for all choices.
          </p>
        )}
        {errors.images && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {errors.images}
          </p>
        )}
      </FormSection>

      <FormSection
        title="Variants"
        hint="Options like size or colour. Leave this empty if the product comes in one version."
        action={
          <Button onClick={onAddGroup} type="button" variant="outline">
            Add an option
          </Button>
        }
      >
        <button
          className="text-left text-sm text-muted underline underline-offset-4 hover:text-foreground"
          onClick={() => setOptionHelpOpen((open) => !open)}
          type="button"
        >
          {optionHelpOpen ? "Hide help" : "How do options work?"}
        </button>
        {optionHelpOpen && (
          <p className="mt-2 rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm leading-6 text-muted">
            Name the option (for example <strong>Size</strong>) and list its choices separated by commas
            (<strong>S, M, L</strong>). With two options, every combination becomes a variant with its own
            stock: Size S, M, L and Colour Black, Tan make 6 variants.
          </p>
        )}
        <div className="mt-4 grid gap-4">
          {values.groups.map((group, index) => (
            <div
              className="grid gap-4 rounded-md border border-border p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end"
              key={index}
            >
              <Input
                id={`variant-name-${index}`}
                label="Option name"
                onChange={(event) =>
                  onChange({
                    groups: values.groups.map((entry, position) =>
                      position === index ? { ...entry, name: event.target.value } : entry,
                    ),
                  })
                }
                placeholder="Size"
                value={group.name}
              />
              <Input
                id={`variant-options-${index}`}
                label="Choices, separated by commas"
                onChange={(event) =>
                  onChange({
                    groups: values.groups.map((entry, position) =>
                      position === index ? { ...entry, options: event.target.value } : entry,
                    ),
                  })
                }
                placeholder="S, M, L"
                value={group.options}
              />
              <button
                aria-label={`Remove the ${group.name || `option ${index + 1}`}`}
                className="min-h-11 rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:bg-surface"
                onClick={() => onRemoveGroup(index)}
                type="button"
              >
                Remove
              </button>
            </div>
          ))}
          <p className="text-sm text-muted" role="status">
            {variants.length === 0
              ? "No options: shoppers buy this product as a single item."
              : `This creates ${variants.length} variant${variants.length === 1 ? "" : "s"}: ${variants.slice(0, 12).join(", ")}${variants.length > 12 ? ", ..." : ""}.`}
          </p>
        </div>
      </FormSection>

      {variants.length > 1 && (
        <FormSection
          title="Prices"
          hint="Each variant sells at the main price unless you enter its own, for example when XL costs more. Leave a box empty to use the main price."
        >
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full min-w-[22rem] text-left text-sm">
              <thead className="bg-surface-subtle text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">Variant</th>
                  <th className="px-3 py-2 font-semibold">Price (NGN)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {variants.map((label) => (
                  <tr key={label}>
                    <td className="px-3 py-2 text-foreground">{label}</td>
                    <td className="px-3 py-2">
                      <input
                        aria-label={`Price for ${label} in naira`}
                        className="min-h-10 w-full max-w-40 rounded-md border border-border px-3 tabular-nums"
                        inputMode="decimal"
                        onChange={(event) =>
                          onChange({ variantPrices: { ...values.variantPrices, [label]: event.target.value } })
                        }
                        placeholder={values.price || "Main price"}
                        value={values.variantPrices[label] ?? ""}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {errors.variantPrices && (
            <p className="mt-3 text-sm text-danger" role="alert">
              {errors.variantPrices}
            </p>
          )}
        </FormSection>
      )}

      {includeStock && (
        <FormSection
          title="Opening stock"
          hint={
            variants.length > 1
              ? `How many you have of each of the ${variants.length} variants now. You can adjust stock per variant later in Inventory.`
              : "How many you have now. Later changes are recorded in Inventory."
          }
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              error={errors.onHand}
              id="product-on-hand"
              label={variants.length > 1 ? "Units of each variant" : "Units in stock"}
              min="0"
              onChange={(event) => onChange({ onHand: event.target.value })}
              type="number"
              value={values.onHand}
            />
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
