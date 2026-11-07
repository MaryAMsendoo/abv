"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { uploadProductImage } from "@/services/catalogApi";

/** Must match MAX_UPLOAD_BYTES in the API (src/media/image-processing.ts). */
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type ProductFormValues = {
  name: string;
  brand: string;
  description: string;
  categoryId: string;
  price: string;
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
  brand: "",
  description: "",
  categoryId: "",
  price: "",
  image: "",
  imageAlt: "",
  groups: [],
  onHand: "0",
  reorderPoint: "10",
};

export function validateProductForm(
  values: ProductFormValues,
  includeStock: boolean,
): ProductFormErrors {
  const errors: ProductFormErrors = {};
  const price = Number(values.price);

  if (!values.name.trim()) errors.name = "Give the product a name.";
  if (!values.categoryId) errors.categoryId = "Choose a category.";
  if (!Number.isFinite(price) || price <= 0) errors.price = "Enter a price above zero.";
  if (values.image && !values.imageAlt.trim()) {
    errors.imageAlt = "Describe the image for screen readers.";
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
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError("Images must be 5 MB or smaller. Choose a smaller photo.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploading(true);
    setUploadError("");
    try {
      const url = await uploadProductImage(file);
      onChange({ image: url });
      if (!values.imageAlt) {
        onChange({ image: url, imageAlt: file.name.replace(/\.[^/.]+$/, "") });
      }
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "The image could not be uploaded. Try again.",
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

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
          <Input
            id="product-brand"
            label="Brand (optional)"
            onChange={(event) => onChange({ brand: event.target.value })}
            value={values.brand}
          />
          <Textarea
            id="product-description"
            label="Description"
            onChange={(event) => onChange({ description: event.target.value })}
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
        <div className="mt-5 grid gap-5">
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
        </div>
      </FormSection>

      <FormSection>
        <h3 className="text-base font-semibold text-foreground">Imagery</h3>
        <div className="mt-5 grid gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-foreground" htmlFor="product-image-upload">
              Upload product photo
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                id="product-image-upload"
                onChange={handleFileChange}
                ref={fileInputRef}
                type="file"
              />
              <Button
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                type="button"
                variant="outline"
              >
                {uploading ? "Uploading..." : "Choose image file"}
              </Button>
              <span className="text-xs text-muted">
                JPEG, PNG or WebP, up to 5 MB. Photos are resized to 2000 px and saved
                without camera or location details.
              </span>
            </div>
            {uploadError && <p className="text-sm text-danger">{uploadError}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              error={errors.imageAlt}
              id="product-image-alt"
              label="Alt text (image description)"
              onChange={(event) => onChange({ imageAlt: event.target.value })}
              required={Boolean(values.image)}
              value={values.imageAlt}
            />
          </div>

          {values.image && (
            <div className="flex items-center gap-4 rounded-md border border-border bg-surface-subtle p-4">
              <img
                alt={values.imageAlt || "Product preview"}
                className="size-20 shrink-0 rounded-md border border-border bg-white object-contain"
                src={values.image}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-mono text-muted">{values.image}</p>
                <p className="mt-1 text-xs text-emerald-600 font-medium">Image ready for product</p>
              </div>
            </div>
          )}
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
            This opening quantity and reorder point will be applied to each generated variant.
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Input
              error={errors.onHand}
              id="product-on-hand"
              label="Opening units per variant"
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
