"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { NumberInput } from "@/components/ui/NumberInput";
import {
  ProductImagesEditor,
  type ProductImageDraft,
} from "@/components/admin/products/ProductImagesEditor";
import {
  buildStockGrid,
  colourLeads,
  emptyPhotoDetails,
  expandSizeRange,
  parseSizes,
  SIZE_PRESETS,
  totalUnits,
  type PhotoDetails,
} from "@/lib/photo-stock";

const fieldClass =
  "min-h-10 w-full rounded-md border border-border bg-white px-3 text-sm text-foreground focus:border-brand-copper";

/**
 * Photos with their details: each photo can be a colour (or style) with a
 * short note, its own price and units per size. Photos that share a colour
 * name are one colour; photos without a name show for every colour. Sizes
 * are set once for the product.
 */
export function PhotoStockEditor({
  images,
  setImages,
  sizes,
  setSizes,
  mainPrice,
  productName,
  disabled = false,
}: {
  images: ProductImageDraft[];
  setImages: Dispatch<SetStateAction<ProductImageDraft[]>>;
  sizes: string[];
  setSizes: (sizes: string[]) => void;
  /** Naira as typed in the details: the first colour's price. */
  mainPrice: string;
  productName: string;
  disabled?: boolean;
}) {
  const [sizeText, setSizeText] = useState(sizes.join(", "));
  const ready = images.filter((image) => image.status === "ready");
  const photos = ready.map((image) => ({ id: image.id, details: image.details ?? emptyPhotoDetails() }));
  const leads = colourLeads(photos);
  const anyNamed = photos.some((photo) => photo.details.colour.trim());
  const result = buildStockGrid(photos, sizes, mainPrice);
  const sizeKeys = sizes.length ? sizes : [""];
  const firstPhotoId = photos[0]?.id;
  const firstColourId = photos.find((photo) => leads.get(photo.id) === photo.id)?.id;

  function update(id: string, patch: Partial<PhotoDetails>) {
    setImages((current) =>
      current.map((image) =>
        image.id === id ? { ...image, details: { ...(image.details ?? emptyPhotoDetails()), ...patch } } : image,
      ),
    );
  }

  function applySizes(text: string) {
    setSizeText(text);
    setSizes(parseSizes(text));
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-2 rounded-lg border border-border bg-surface-subtle p-4">
        <label className="text-sm font-medium text-foreground" htmlFor="product-sizes">
          Sizes <span className="font-normal text-muted">(optional, separated by commas)</span>
        </label>
        <input
          className={fieldClass}
          disabled={disabled}
          id="product-sizes"
          onChange={(event) => applySizes(event.target.value)}
          placeholder="e.g. 38-42, or 38, 39, 40, or S, M, L. Leave empty if it has no sizes."
          value={sizeText}
        />
        {sizes.some((size) => expandSizeRange(size).length > 1) && (
          <p className="flex flex-wrap items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900" role="status">
            &ldquo;{sizes.find((size) => expandSizeRange(size).length > 1)}&rdquo; is saved as one size, so shoppers can&apos;t pick
            their own. Split it, then enter units for each size.
            <button
              className="rounded-full border border-amber-400 bg-white px-3 py-1 font-semibold hover:bg-amber-100"
              disabled={disabled}
              onClick={() => applySizes(sizes.join(", "))}
              type="button"
            >
              Split into separate sizes
            </button>
          </p>
        )}
        {sizes.length > 0 && (
          <p className="text-xs text-muted">
            {sizes.length} {sizes.length === 1 ? "size" : "sizes"}: <span className="font-medium text-foreground">{sizes.join(", ")}</span>
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted">Quick fill:</span>
          {SIZE_PRESETS.map((preset) => (
            <button
              className="rounded-full border border-border bg-white px-3 py-1 font-medium text-foreground hover:border-brand-copper hover:text-brand-copper disabled:opacity-50"
              disabled={disabled}
              key={preset.label}
              onClick={() => applySizes(preset.sizes.join(", "))}
              type="button"
            >
              {preset.label}
            </button>
          ))}
          {sizes.length > 0 && (
            <button
              className="rounded-full px-2 py-1 text-muted underline underline-offset-2 hover:text-foreground"
              disabled={disabled}
              onClick={() => applySizes("")}
              type="button"
            >
              No sizes
            </button>
          )}
        </div>
      </div>

      <ProductImagesEditor
        disabled={disabled}
        images={images}
        productName={productName}
        renderDetails={(image) => {
          const details = image.details ?? emptyPhotoDetails();
          const lead = leads.get(image.id);
          const isLead = lead === image.id;
          const leadName = lead ? photos.find((photo) => photo.id === lead)?.details.colour.trim() : "";
          const isFirst = image.id === firstPhotoId;
          const isFirstColour = image.id === firstColourId;
          // Units show on each colour's first photo, or on the first photo when nothing is named.
          const showStock = anyNamed ? isLead : isFirst;
          return (
            <div className="grid gap-3">
              <div className="grid gap-1">
                <label className="text-xs font-medium text-foreground" htmlFor={`photo-colour-${image.id}`}>
                  Colour or style {isFirst && !anyNamed ? "(optional)" : ""}
                </label>
                <input
                  className={fieldClass}
                  disabled={disabled}
                  id={`photo-colour-${image.id}`}
                  maxLength={80}
                  onChange={(event) => update(image.id, { colour: event.target.value })}
                  placeholder={isFirst ? "e.g. Black" : "e.g. Brown, or empty for a general photo"}
                  value={details.colour}
                />
              </div>

              {lead && !isLead && (
                <p className="rounded-md bg-surface-subtle px-3 py-2 text-xs text-muted">
                  Another photo of <strong className="text-foreground">{leadName}</strong>. Its details are on {leadName}&apos;s
                  first photo.
                </p>
              )}
              {!lead && !isFirst && (
                <p className="rounded-md bg-surface-subtle px-3 py-2 text-xs text-muted">
                  General photo: shows for every colour.
                </p>
              )}

              {isLead && (
                <>
                  <div className="grid gap-1">
                    <label className="text-xs font-medium text-foreground" htmlFor={`photo-note-${image.id}`}>
                      Short note <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input
                      className={fieldClass}
                      disabled={disabled}
                      id={`photo-note-${image.id}`}
                      maxLength={200}
                      onChange={(event) => update(image.id, { note: event.target.value })}
                      placeholder="e.g. Matte finish, gold buckle"
                      value={details.note}
                    />
                  </div>
                  <div className="grid gap-1">
                    <label className="text-xs font-medium text-foreground" htmlFor={`photo-price-${image.id}`}>
                      Price (NGN)
                    </label>
                    {isFirstColour ? (
                      <p className="min-h-10 rounded-md border border-dashed border-border px-3 py-2 text-sm text-muted">
                        The main price{mainPrice ? `: ${Number(mainPrice).toLocaleString("en-NG")}` : ""}
                      </p>
                    ) : (
                      <NumberInput
                        className={`${fieldClass} tabular-nums`}
                        decimal
                        disabled={disabled}
                        id={`photo-price-${image.id}`}
                        onChange={(event) => update(image.id, { price: event.target.value })}
                        placeholder={mainPrice ? `Main price: ${Number(mainPrice).toLocaleString("en-NG")}` : "Main price"}
                        value={details.price}
                      />
                    )}
                  </div>
                </>
              )}

              {showStock && (
                <fieldset className="grid gap-2">
                  <legend className="text-xs font-medium text-foreground">
                    {sizes.length ? "Units in stock per size" : "Units in stock"}{" "}
                    {sizes.length > 0 && <span className="font-normal text-muted">(0 or empty = not available)</span>}
                  </legend>
                  <div className={sizes.length ? "grid grid-cols-3 gap-2 sm:grid-cols-4" : "max-w-40"}>
                    {sizeKeys.map((size) => (
                      <label className="grid gap-0.5 text-center" key={size || "units"}>
                        {size && <span className="text-xs font-semibold text-foreground">{size}</span>}
                        <NumberInput
                          aria-label={size ? `Units of ${details.colour || "this product"} in size ${size}` : "Units in stock"}
                          className={`${fieldClass} px-2 text-center tabular-nums ${
                            Number(details.units[size] || 0) === 0 ? "bg-surface text-muted" : ""
                          }`}
                          disabled={disabled}
                          onChange={(event) => update(image.id, { units: { ...details.units, [size]: event.target.value } })}
                          placeholder="0"
                          value={details.units[size] ?? ""}
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
          );
        }}
        setImages={setImages}
      />

      {ready.length > 0 && (
        <p
          className={`rounded-md px-3 py-2 text-sm ${result.problem ? "border border-amber-300 bg-amber-50 text-amber-900" : "bg-surface-subtle text-muted"}`}
          role="status"
        >
          {result.grid === null
            ? result.problem
            : `${result.grid.colours.length ? `${result.grid.colours.length} ${result.grid.colours.length === 1 ? "colour" : "colours"}` : "One version"}${
                sizes.length ? ` × ${sizes.length} sizes` : ""
              } · ${totalUnits(result.grid).toLocaleString("en-NG")} units in stock`}
        </p>
      )}
    </div>
  );
}
