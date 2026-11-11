"use client";

import { useRef, useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Icon } from "@/components/shared/Icon";
import { addReviewPhoto, removeReviewPhoto, type ReviewPhoto } from "@/services/reviewsApi";

const MAX_PHOTOS = 3;

/** Thumbnails that open a larger view. Plain <img>: the API redirects to a short-lived link. */
export function ReviewPhotoStrip({ photos, label }: { photos: ReviewPhoto[]; label: string }) {
  const [open, setOpen] = useState<ReviewPhoto | null>(null);
  if (photos.length === 0) return null;
  return (
    <>
      <ul className="mt-3 flex flex-wrap gap-2">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <button
              aria-label={`View photo ${index + 1} from ${label}`}
              className="block size-20 overflow-hidden rounded-md border border-border bg-surface hover:border-brand-copper"
              onClick={() => setOpen(photo)}
              type="button"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" className="size-full object-cover" loading="lazy" src={photo.url} />
            </button>
          </li>
        ))}
      </ul>
      <Modal onClose={() => setOpen(null)} open={open !== null} size="lg" title={`Photo from ${label}`}>
        {open && (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt={`Photo from ${label}`} className="mx-auto max-h-[70vh] w-auto rounded-md" src={open.url} />
        )}
      </Modal>
    </>
  );
}

/** Add or remove photos on your own review while it waits for approval. */
export function ReviewPhotoEditor({
  reviewId,
  photos,
  onChange,
}: {
  reviewId: string;
  photos: ReviewPhoto[];
  onChange: (photos: ReviewPhoto[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function add(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const photo = await addReviewPhoto(reviewId, file);
      onChange([...photos, photo]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The photo couldn't be added. Try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove(photo: ReviewPhoto) {
    setBusy(true);
    setError("");
    try {
      await removeReviewPhoto(reviewId, photo.id);
      onChange(photos.filter((item) => item.id !== photo.id));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The photo couldn't be removed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium text-foreground">
        Photos <span className="font-normal text-muted">(optional, up to {MAX_PHOTOS})</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {photos.map((photo) => (
          <div className="relative size-20 overflow-hidden rounded-md border border-border bg-surface" key={photo.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="Your photo" className="size-full object-cover" src={photo.url} />
            <button
              aria-label="Remove this photo"
              className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
              disabled={busy}
              onClick={() => void remove(photo)}
              type="button"
            >
              <Icon className="size-3.5" name="close" />
            </button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button
            className="grid size-20 place-items-center rounded-md border border-dashed border-border bg-white text-center text-xs text-muted hover:border-brand-copper hover:text-brand-copper disabled:opacity-60"
            disabled={busy}
            onClick={() => input.current?.click()}
            type="button"
          >
            {busy ? "Adding…" : "+ Add photo"}
          </button>
        )}
        <input
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          id={`review-photo-${reviewId}`}
          onChange={(event) => void add(event.target.files?.[0])}
          ref={input}
          tabIndex={-1}
          type="file"
        />
      </div>
      <p className="text-xs text-muted">Photos show with your review once it&apos;s approved.</p>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
