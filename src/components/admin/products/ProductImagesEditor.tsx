"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type DragEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import type { PhotoDetails } from "@/lib/photo-stock";
import { Button } from "@/components/ui/Button";
import { uploadProductImage } from "@/services/catalogApi";

/** Must match MAX_UPLOAD_BYTES in the API (src/media/image-processing.ts). */
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
/** Must match MAX_PRODUCT_IMAGES in the API. */
export const MAX_PRODUCT_IMAGES = 10;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export type ProductImageDraft = {
  /** Local id for React keys; not saved. */
  id: string;
  /** Empty while uploading. */
  url: string;
  altText: string;
  status: "uploading" | "ready" | "error";
  /** Local preview shown while uploading. */
  previewUrl?: string;
  error?: string;
  fileName?: string;
  /** The option value this photo shows, e.g. { group: "Colour", value: "Red" }. */
  option?: PhotoOption | null;
  /** Photo-card editor: this photo's colour, note, price and units. */
  details?: PhotoDetails;
};

export type PhotoOption = { group: string; value: string };

/** The options a photo can be linked to, e.g. [{ group: "Colour", values: ["Red", "Black"] }]. */
export type PhotoOptionChoices = { group: string; values: string[] }[];

export function draftsFromImages(
  images: { url: string; altText: string; option?: PhotoOption | null }[],
): ProductImageDraft[] {
  return images.map((image, index) => ({
    id: `saved-${index}-${image.url}`,
    url: image.url,
    altText: image.altText,
    status: "ready",
    option: image.option ?? null,
  }));
}

/** The photos ready to save, in order, each with the option it shows (if any). */
export function readyImages(drafts: ProductImageDraft[], choices?: PhotoOptionChoices) {
  const valid = (option: PhotoOption | null | undefined) =>
    !!option && (!choices || choices.some((choice) => choice.group === option.group && choice.values.includes(option.value)));
  return drafts
    .filter((draft) => draft.status === "ready" && draft.url)
    .map((draft) => ({
      url: draft.url,
      altText: draft.altText.trim(),
      option: valid(draft.option) ? draft.option! : null,
    }));
}

const OPTION_SEPARATOR = "\u0000";

let localCounter = 0;
function localId() {
  localCounter += 1;
  return `local-${Date.now()}-${localCounter}`;
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

type Props = {
  images: ProductImageDraft[];
  setImages: Dispatch<SetStateAction<ProductImageDraft[]>>;
  /** Used as the description when a photo has none. */
  productName: string;
  disabled?: boolean;
  /** When given, each photo can be linked to one option value (like a colour). */
  optionChoices?: PhotoOptionChoices;
  /** Extra fields under each photo (the photo-card editor); replaces the link box. */
  renderDetails?: (image: ProductImageDraft, index: number) => ReactNode;
};

/**
 * Photo manager for a product: add several photos at once (button or drag
 * and drop), reorder by dragging or with the arrow buttons, choose the main
 * photo, describe each one, and remove photos. Works before the product is
 * saved; nothing is stored on the product until the form is saved.
 */
export function ProductImagesEditor({
  images,
  setImages,
  productName,
  disabled = false,
  optionChoices = [],
  renderDetails,
}: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const [openAlt, setOpenAlt] = useState<string | null>(null);

  const remaining = MAX_PRODUCT_IMAGES - images.length;

  async function addFiles(files: File[]) {
    setNotice("");
    const problems: string[] = [];
    const accepted: File[] = [];
    for (const file of files) {
      if (!ACCEPTED.includes(file.type)) problems.push(`${file.name}: use JPEG, PNG or WebP.`);
      else if (file.size > MAX_IMAGE_BYTES) problems.push(`${file.name}: larger than 5 MB.`);
      else accepted.push(file);
    }
    const room = Math.max(0, MAX_PRODUCT_IMAGES - images.length);
    if (accepted.length > room) {
      problems.push(
        `Only ${MAX_PRODUCT_IMAGES} photos are allowed, so ${accepted.length - room} were not added.`,
      );
      accepted.splice(room);
    }
    if (problems.length) setNotice(problems.join(" "));
    if (accepted.length === 0) return;

    const queued = accepted.map((file) => ({
      file,
      draft: {
        id: localId(),
        url: "",
        altText: "",
        status: "uploading" as const,
        previewUrl: URL.createObjectURL(file),
        fileName: file.name,
      },
    }));
    setImages((current) => [...current, ...queued.map((entry) => entry.draft)]);

    // One at a time keeps uploads reliable on slow connections.
    for (const { file, draft } of queued) {
      try {
        const url = await uploadProductImage(file);
        setImages((current) =>
          current.map((item) => (item.id === draft.id ? { ...item, url, status: "ready" } : item)),
        );
      } catch (error) {
        setImages((current) =>
          current.map((item) =>
            item.id === draft.id
              ? {
                  ...item,
                  status: "error",
                  error: error instanceof Error ? error.message : "Upload failed.",
                }
              : item,
          ),
        );
      }
    }
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    void addFiles(files);
  }

  function remove(id: string) {
    setImages((current) => {
      const found = current.find((item) => item.id === id);
      if (found?.previewUrl) URL.revokeObjectURL(found.previewUrl);
      return current.filter((item) => item.id !== id);
    });
  }

  function reorder(from: number, to: number) {
    setImages((current) => move(current, from, to));
  }

  function setAlt(id: string, altText: string) {
    setImages((current) => current.map((item) => (item.id === id ? { ...item, altText } : item)));
  }

  function setOption(id: string, encoded: string) {
    const [group, value] = encoded.split(OPTION_SEPARATOR);
    const option = group && value ? { group, value } : null;
    setImages((current) => current.map((item) => (item.id === id ? { ...item, option } : item)));
  }

  const hasChoices = !renderDetails && optionChoices.some((choice) => choice.values.length > 0);
  // Photos not yet linked to a choice: the shop can't show them as choices.
  const unlinked = images.filter((image) => image.status === "ready" && !image.option).length;

  // Dropping files on the area adds them; dragging a tile reorders.
  function onAreaDragOver(event: DragEvent) {
    if (disabled) return;
    if (event.dataTransfer.types.includes("Files")) {
      event.preventDefault();
      setDropActive(true);
    }
  }

  function onAreaDrop(event: DragEvent) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setDropActive(false);
    void addFiles(Array.from(event.dataTransfer.files));
  }

  const uploading = images.some((item) => item.status === "uploading");

  return (
    <div className="grid gap-4">
      <div
        className={`rounded-lg border-2 border-dashed p-5 transition-colors ${
          dropActive ? "border-brand-copper bg-brand-copper/5" : "border-border bg-surface-subtle"
        }`}
        onDragLeave={() => setDropActive(false)}
        onDragOver={onAreaDragOver}
        onDrop={onAreaDrop}
      >
        <div className="flex flex-wrap items-center gap-4">
          <input
            accept={ACCEPTED.join(",")}
            className="hidden"
            id="product-images-input"
            multiple
            onChange={onPick}
            ref={fileInput}
            type="file"
          />
          <Button
            disabled={disabled || remaining <= 0}
            onClick={() => fileInput.current?.click()}
            type="button"
            variant="outline"
          >
            {images.length === 0 ? "Add photos" : "Add more photos"}
          </Button>
          <div className="min-w-0 flex-1 text-sm leading-6 text-muted">
            <p>
              Drag photos here or choose several at once. Up to {MAX_PRODUCT_IMAGES} photos, JPEG, PNG or
              WebP, 5 MB each.
            </p>
            <p className="text-xs">
              {images.length}/{MAX_PRODUCT_IMAGES} added. The first photo is the main one shoppers see
              first. Drag photos, or use the arrows, to change the order.
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <p className="text-sm text-danger" role="alert">
          {notice}
        </p>
      )}

      {hasChoices && unlinked > 0 && (
        <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm leading-6 text-amber-900" role="status">
          <strong>Link each photo to what it shows.</strong> Under each photo, use &ldquo;Which one is this?&rdquo; to
          pick its {optionChoices.map((choice) => choice.group.toLowerCase()).join(" or ")}. Shoppers then choose by
          tapping the photo, and its price shows straight away. {unlinked} {unlinked === 1 ? "photo isn't" : "photos aren't"} linked yet.
        </p>
      )}

      {images.length > 0 && (
        <ol
          aria-label="Product photos in display order"
          className={
            renderDetails
              ? "grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3"
              : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
          }
        >
          {images.map((image, index) => {
            const isMain = index === 0;
            return (
              <li
                className={`group relative flex flex-col overflow-hidden rounded-lg border bg-white ${
                  isMain ? `${renderDetails ? "" : "col-span-2 row-span-2"} border-brand-copper` : "border-border"
                } ${dragIndex === index ? "opacity-50" : ""}`}
                draggable={!disabled && image.status !== "uploading"}
                key={image.id}
                onDragEnd={() => setDragIndex(null)}
                onDragOver={(event) => {
                  if (dragIndex !== null) event.preventDefault();
                }}
                onDragStart={(event) => {
                  setDragIndex(index);
                  event.dataTransfer.effectAllowed = "move";
                }}
                onDrop={(event) => {
                  if (dragIndex === null) return;
                  event.preventDefault();
                  reorder(dragIndex, index);
                  setDragIndex(null);
                }}
              >
                <div className={`relative w-full bg-surface ${renderDetails ? "aspect-[4/3]" : "aspect-square"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={image.altText || productName || `Photo ${index + 1}`}
                    className={`h-full w-full object-contain p-2 ${image.status === "uploading" ? "opacity-60" : ""}`}
                    src={image.url || image.previewUrl}
                  />
                  {isMain && (
                    <span className="absolute left-2 top-2 rounded-sm bg-brand-copper px-2 py-0.5 text-xs font-semibold text-white">
                      Main photo
                    </span>
                  )}
                  {image.status === "uploading" && (
                    <span className="absolute inset-x-2 bottom-2 rounded-sm bg-white/90 px-2 py-1 text-center text-xs font-medium text-foreground" role="status">
                      Uploading...
                    </span>
                  )}
                  {image.status === "error" && (
                    <span className="absolute inset-x-2 bottom-2 rounded-sm bg-danger/90 px-2 py-1 text-center text-xs font-medium text-white" role="alert">
                      {image.error ?? "Upload failed."}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1 border-t border-border p-2">
                  <IconButton
                    disabled={disabled || index === 0}
                    label={`Move photo ${index + 1} earlier`}
                    onClick={() => reorder(index, index - 1)}
                  >
                    ←
                  </IconButton>
                  <IconButton
                    disabled={disabled || index === images.length - 1}
                    label={`Move photo ${index + 1} later`}
                    onClick={() => reorder(index, index + 1)}
                  >
                    →
                  </IconButton>
                  {!isMain && image.status === "ready" && (
                    <button
                      className="min-h-9 rounded-md px-2 text-xs font-semibold text-foreground underline underline-offset-2 hover:text-brand-copper disabled:opacity-50"
                      disabled={disabled}
                      onClick={() => reorder(index, 0)}
                      type="button"
                    >
                      Make main
                    </button>
                  )}
                  {image.status === "ready" && (
                    <button
                      aria-expanded={openAlt === image.id}
                      className="min-h-9 rounded-md px-2 text-xs font-semibold text-foreground underline underline-offset-2 hover:text-brand-copper"
                      onClick={() => setOpenAlt((current) => (current === image.id ? null : image.id))}
                      type="button"
                    >
                      {image.altText ? "Edit description" : "Describe"}
                    </button>
                  )}
                  <button
                    aria-label={`Remove photo ${index + 1}`}
                    className="ml-auto min-h-9 rounded-md px-2 text-xs font-semibold text-danger hover:bg-danger/5 disabled:opacity-50"
                    disabled={disabled}
                    onClick={() => remove(image.id)}
                    type="button"
                  >
                    Remove
                  </button>
                </div>

                {hasChoices && image.status === "ready" && (
                  <div className="border-t border-border p-2">
                    <label className="text-xs font-medium text-foreground" htmlFor={`photo-option-${image.id}`}>
                      Which one is this?
                    </label>
                    <select
                      className="mt-1 w-full rounded-md border border-border bg-white px-2 py-1.5 text-sm"
                      disabled={disabled}
                      id={`photo-option-${image.id}`}
                      onChange={(event) => setOption(image.id, event.target.value)}
                      value={image.option ? `${image.option.group}${OPTION_SEPARATOR}${image.option.value}` : ""}
                    >
                      <option value="">Not linked (shows for every choice)</option>
                      {optionChoices.map((choice) => (
                        <optgroup key={choice.group} label={choice.group}>
                          {choice.values.map((value) => (
                            <option key={value} value={`${choice.group}${OPTION_SEPARATOR}${value}`}>
                              {choice.group}: {value}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                )}

                {renderDetails && image.status === "ready" && (
                  <div className="border-t border-border p-3">{renderDetails(image, index)}</div>
                )}

                {openAlt === image.id && (
                  <div className="border-t border-border p-2">
                    <label className="text-xs font-medium text-foreground" htmlFor={`alt-${image.id}`}>
                      Photo description (for screen readers and search)
                    </label>
                    <input
                      className="mt-1 w-full rounded-md border border-border px-2 py-1.5 text-sm"
                      id={`alt-${image.id}`}
                      maxLength={500}
                      onChange={(event) => setAlt(image.id, event.target.value)}
                      placeholder={productName ? `e.g. ${productName}, side view` : "e.g. Leather bag, side view"}
                      value={image.altText}
                    />
                    <p className="mt-1 text-xs text-muted">Leave empty to use the product name.</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {uploading && (
        <p className="text-xs text-muted" role="status">
          Photos are uploading. You can keep filling in the form.
        </p>
      )}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      className="grid size-9 place-items-center rounded-md border border-border text-sm text-foreground hover:bg-surface disabled:opacity-40"
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
    </button>
  );
}
