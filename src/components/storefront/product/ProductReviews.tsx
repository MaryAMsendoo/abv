"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ReviewPhotoEditor, ReviewPhotoStrip } from "@/components/storefront/product/ReviewPhotos";
import { useAuth } from "@/context/auth-context";
import { usePublicSettings } from "@/lib/public-settings";
import {
  deleteCustomerReview,
  fetchCustomerProductReview,
  fetchProductReviews,
  submitProductReview,
  updateCustomerReview,
  type CustomerReview,
  type PublicProductReview,
  type ReviewPage,
} from "@/services/reviewsApi";

import { useNoticeToast } from "@/components/ui/Toast";
const PAGE_SIZE = 10;

function StarRating({ rating }: { rating: number }) {
  const fullStars = Math.round(rating);
  return (
    <span aria-label={`${rating.toFixed(1)} out of 5 stars`} className="text-amber-700">
      {"★".repeat(fullStars)}
      <span className="text-border">{"★".repeat(5 - fullStars)}</span>
    </span>
  );
}

export function ProductReviews({
  productId,
  rating,
  reviewCount,
}: {
  productId: string;
  rating: number;
  reviewCount: number;
}) {
  const { account, loading: authLoading } = useAuth();
  const isCustomer = account?.roles.includes("customer") ?? false;
  const reviewsEnabled = usePublicSettings().product_reviews_enabled;
  const [publicPage, setPublicPage] = useState<ReviewPage<PublicProductReview> | null>(null);
  const [myReview, setMyReview] = useState<CustomerReview | null>(null);
  const [ratingInput, setRatingInput] = useState("5");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useNoticeToast();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    Promise.all([
      fetchProductReviews(productId),
      isCustomer ? fetchCustomerProductReview(productId) : Promise.resolve(null),
    ])
      .then(([publicReviews, customerReview]) => {
        if (!active) return;
        setPublicPage(publicReviews);
        setMyReview(customerReview);
        if (customerReview) {
          setRatingInput(String(customerReview.rating));
          setTitle(customerReview.title ?? "");
          setBody(customerReview.body);
        } else {
          setRatingInput("5");
          setTitle("");
          setBody("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Reviews could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isCustomer, productId]);

  async function loadMore() {
    if (!publicPage || publicPage.page.page >= publicPage.page.pageCount) return;
    setLoadingMore(true);
    setError("");
    try {
      const next = await fetchProductReviews(productId, publicPage.page.page + 1);
      setPublicPage({
        ...next,
        reviews: [...publicPage.reviews, ...next.reviews],
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "More reviews could not be loaded.",
      );
    } finally {
      setLoadingMore(false);
    }
  }

  async function saveReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const input = {
      rating: Number(ratingInput),
      ...(title.trim() ? { title: title.trim() } : {}),
      body: body.trim(),
    };
    try {
      const review = myReview
        ? await updateCustomerReview(myReview.id, input)
        : await submitProductReview(productId, input);
      setMyReview(review);
      setNotice(
        myReview
          ? "Your review was updated. It shows on the shop once we've checked it."
          : "Thanks for your review! It shows on the shop once we've checked it.",
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Your review could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeReview() {
    if (!myReview) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await deleteCustomerReview(myReview.id);
      setMyReview(null);
      setRatingInput("5");
      setTitle("");
      setBody("");
      setNotice("Your pending review was deleted.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Your review could not be deleted.",
      );
    } finally {
      setSaving(false);
    }
  }

  const pendingReview = myReview?.status === "pending";
  const reviews = publicPage?.reviews ?? [];

  return (
    <section aria-labelledby="reviews-heading" className="grid gap-6" id="reviews">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-foreground" id="reviews-heading">
            Customer reviews
          </h2>
          <p className="mt-1 text-sm text-muted">
            {reviewCount > 0
              ? `${reviewCount} approved ${reviewCount === 1 ? "review" : "reviews"}`
              : "No approved reviews yet"}
          </p>
        </div>
        {reviewCount > 0 && <StarRating rating={rating} />}
      </div>

      {error && (
        <p className="rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-md border border-success/30 bg-success/5 px-4 py-3 text-sm text-success" role="status">
          {notice}
        </p>
      )}

      {authLoading || loading ? (
        <p className="text-sm text-muted">Checking your account…</p>
      ) : !reviewsEnabled ? (
        <p className="rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm text-muted">
          New reviews are paused for now.
        </p>
      ) : isCustomer && !myReview ? (
        <form className="grid gap-3 rounded-lg border border-border bg-surface-subtle p-4" onSubmit={saveReview}>
          <h3 className="font-semibold text-foreground">Write a review</h3>
          <p className="text-sm text-muted">
            Reviews show once we've checked them. You can write one review per product.
          </p>
          <label className="grid max-w-48 gap-1 text-sm font-medium text-foreground" htmlFor="review-rating">
            Rating
            <select
              className="h-11 rounded-md border border-border bg-white px-3 text-sm"
              id="review-rating"
              onChange={(event) => setRatingInput(event.target.value)}
              value={ratingInput}
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>{value} out of 5</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-foreground" htmlFor="review-title">
            Title <span className="font-normal text-muted">(optional)</span>
            <input
              className="h-11 rounded-md border border-border bg-white px-3 text-sm"
              id="review-title"
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-foreground" htmlFor="review-body">
            Review
            <textarea
              className="min-h-28 rounded-md border border-border bg-white px-3 py-2 text-sm"
              id="review-body"
              maxLength={2000}
              onChange={(event) => setBody(event.target.value)}
              required
              value={body}
            />
          </label>
          <p className="text-xs text-muted">You can add up to 3 photos after you submit.</p>
          <div>
            <button
              className="min-h-11 rounded-md bg-brand-copper px-5 text-sm font-semibold text-white disabled:opacity-60"
              disabled={saving || !body.trim()}
              type="submit"
            >
              {saving ? "Submitting…" : "Submit review"}
            </button>
          </div>
        </form>
      ) : pendingReview ? (
        <form className="grid gap-3 rounded-lg border border-amber-300 bg-amber-50/60 p-4" onSubmit={saveReview}>
          <div>
            <h3 className="font-semibold text-foreground">Your review is awaiting approval</h3>
            <p className="mt-1 text-sm text-muted">You may edit or delete it while it is pending.</p>
          </div>
          <label className="grid max-w-48 gap-1 text-sm font-medium text-foreground" htmlFor="review-rating">
            Rating
            <select
              className="h-11 rounded-md border border-border bg-white px-3 text-sm"
              id="review-rating"
              onChange={(event) => setRatingInput(event.target.value)}
              value={ratingInput}
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>{value} out of 5</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-foreground" htmlFor="review-title">
            Title <span className="font-normal text-muted">(optional)</span>
            <input
              className="h-11 rounded-md border border-border bg-white px-3 text-sm"
              id="review-title"
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-foreground" htmlFor="review-body">
            Review
            <textarea
              className="min-h-28 rounded-md border border-border bg-white px-3 py-2 text-sm"
              id="review-body"
              maxLength={2000}
              onChange={(event) => setBody(event.target.value)}
              required
              value={body}
            />
          </label>
          {myReview && (
            <ReviewPhotoEditor
              onChange={(photos) => setMyReview({ ...myReview, photos })}
              photos={myReview.photos ?? []}
              reviewId={myReview.id}
            />
          )}
          <div className="flex flex-wrap gap-2">
            <button
              className="min-h-11 rounded-md bg-brand-copper px-5 text-sm font-semibold text-white disabled:opacity-60"
              disabled={saving || !body.trim()}
              type="submit"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
            <button
              className="min-h-11 rounded-md border border-border bg-white px-5 text-sm font-semibold text-foreground disabled:opacity-60"
              disabled={saving}
              onClick={() => void removeReview()}
              type="button"
            >
              Delete pending review
            </button>
          </div>
        </form>
      ) : myReview ? (
        <p className="rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm text-muted">
          Your review is {myReview.status} and can no longer be changed.
        </p>
      ) : account ? (
        <p className="text-sm text-muted">A customer account is required to write a review.</p>
      ) : (
        <p className="text-sm text-muted">
          <Link className="font-semibold text-brand-copper underline" href="/login">
            Sign in
          </Link>{" "}
          to write a review.
        </p>
      )}

      {loading ? (
        <p aria-live="polite" className="text-sm text-muted">Loading approved reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-muted">Approved customer reviews will appear here.</p>
      ) : (
        <div className="grid gap-4">
          {reviews.map((review: PublicProductReview) => (
            <article className="rounded-lg border border-border p-4" key={review.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-foreground">{review.reviewerName}</p>
                <time className="text-xs text-muted" dateTime={review.createdAt}>
                  {new Date(review.createdAt).toLocaleDateString()}
                </time>
              </div>
              <div className="mt-2"><StarRating rating={review.rating} /></div>
              {review.title && <h3 className="mt-2 font-semibold text-foreground">{review.title}</h3>}
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{review.body}</p>
              <ReviewPhotoStrip label={review.reviewerName} photos={review.photos ?? []} />
            </article>
          ))}
        </div>
      )}

      {publicPage && publicPage.page.page < publicPage.page.pageCount && (
        <div>
          <button
            className="min-h-11 rounded-md border border-border px-5 text-sm font-semibold text-foreground disabled:opacity-60"
            disabled={loadingMore}
            onClick={() => void loadMore()}
            type="button"
          >
            {loadingMore
              ? "Loading…"
              : `Load more reviews (${Math.max(reviewCount - reviews.length, 0)} remaining)`}
          </button>
        </div>
      )}
    </section>
  );
}
