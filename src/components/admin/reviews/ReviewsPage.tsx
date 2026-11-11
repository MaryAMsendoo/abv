"use client";

import { useEffect, useState } from "react";
import { ReviewPhotoStrip } from "@/components/storefront/product/ReviewPhotos";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { Pagination } from "@/components/admin/ui/Pagination";
import {
  fetchAdminReviews,
  moderateAdminReview,
  type AdminProductReview,
  type ReviewPage,
  type ReviewStatus,
} from "@/services/reviewsApi";
import { formatDate } from "@/data/admin/format";

import { useNoticeToast } from "@/components/ui/Toast";
/** The moderation queue first; the other tabs are for looking back. */
const TABS: { status: ReviewStatus; label: string; empty: string }[] = [
  { status: "pending", label: "Waiting", empty: "Nothing is waiting. New reviews appear here before anyone sees them." },
  { status: "approved", label: "Approved", empty: "No approved reviews yet." },
  { status: "rejected", label: "Rejected", empty: "No rejected reviews." },
  { status: "hidden", label: "Hidden", empty: "No hidden reviews." },
];

const STATUS: Record<ReviewStatus, { label: string; tone: "warning" | "success" | "danger" | "neutral" }> = {
  pending: { label: "Waiting", tone: "warning" },
  approved: { label: "On the shop", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  hidden: { label: "Hidden", tone: "neutral" },
};

const SEARCH_DELAY_MS = 350;

export function ReviewsPage() {
  const [status, setStatus] = useState<ReviewStatus>("pending");
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<
    (ReviewPage<AdminProductReview> & { statusCounts?: Record<ReviewStatus, number> }) | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useNoticeToast();
  const [actionId, setActionId] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  // Search after a short pause in typing, not on every key.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(term.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [term]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchAdminReviews({ status, q: search || undefined, page })
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Reviews could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, status, search, reload]);

  async function moderate(review: AdminProductReview, nextStatus: "approved" | "rejected" | "hidden") {
    setActionId(review.id);
    setError("");
    setNotice("");
    try {
      await moderateAdminReview(review.id, { status: nextStatus });
      const done = {
        approved: "is now on the shop",
        rejected: "was rejected and won't be shown",
        hidden: "was hidden from the shop",
      }[nextStatus];
      setNotice(`${review.reviewerName}'s review of ${review.productName} ${done}.`);
      setReload((count) => count + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The review could not be moderated.");
    } finally {
      setActionId(null);
    }
  }

  const reviews = result?.reviews ?? [];
  const pageInfo = result?.page;
  const counts = result?.statusCounts;
  const tab = TABS.find((entry) => entry.status === status)!;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Marketing"
        title="Reviews"
        description="New reviews wait here until you approve them. Only approved reviews show on the shop."
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div aria-label="Review status" className="flex flex-wrap gap-2" role="tablist">
          {TABS.map((entry) => {
            const selected = entry.status === status;
            const count = counts?.[entry.status];
            return (
              <button
                aria-selected={selected}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                  selected
                    ? "border-brand-copper bg-brand-copper text-white"
                    : "border-border bg-white text-foreground hover:border-brand-copper"
                }`}
                key={entry.status}
                onClick={() => {
                  setStatus(entry.status);
                  setPage(1);
                  setNotice("");
                }}
                role="tab"
                type="button"
              >
                {entry.label}
                {count !== undefined && (
                  <span
                    className={`rounded-full px-2 text-xs tabular-nums ${
                      selected ? "bg-white/20" : entry.status === "pending" && count > 0 ? "bg-warning/20 text-[#70581c]" : "bg-surface"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="w-full sm:w-72">
          <Input
            id="review-search"
            label="Search"
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Product, customer or words in the review"
            type="search"
            value={term}
          />
        </div>
      </div>

      {error && (
        <p className="rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-md border border-success/30 bg-success/5 px-4 py-3 text-sm text-foreground" role="status">
          {notice}
        </p>
      )}

      {loading && !result ? (
        <Card>
          <p aria-live="polite" className="text-sm text-muted">Loading reviews…</p>
        </Card>
      ) : reviews.length === 0 ? (
        <EmptyState
          description={search ? "No reviews match that search in this tab." : tab.empty}
          title={search ? "No matching reviews" : `No ${tab.label.toLowerCase()} reviews`}
        />
      ) : (
        <div className={`grid gap-4 ${loading ? "opacity-60" : ""}`}>
          {reviews.map((review) => (
            <Card key={review.id}>
              <article className="grid gap-3">
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div className="grid gap-1">
                    <a
                      className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                      href={`/admin/products/${review.productId}`}
                    >
                      {review.productName}
                    </a>
                    <p className="text-sm text-muted">
                      {review.reviewerName} · {formatDate(review.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span aria-label={`${review.rating} out of 5 stars`} className="font-semibold text-amber-700">
                      {"★".repeat(review.rating)}
                      <span className="text-border">{"★".repeat(5 - review.rating)}</span>
                    </span>
                    <Badge tone={STATUS[review.status].tone}>{STATUS[review.status].label}</Badge>
                  </div>
                </header>

                {review.title && <h2 className="font-semibold text-foreground">{review.title}</h2>}
                <p className="whitespace-pre-wrap text-sm leading-6 text-muted">{review.body}</p>
                {(review.photos?.length ?? 0) > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted">Customer photos, shown in the shop once approved:</p>
                    <ReviewPhotoStrip label={review.reviewerName} photos={review.photos ?? []} />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  {review.status !== "approved" && (
                    <Button disabled={actionId !== null} onClick={() => void moderate(review, "approved")} variant="secondary">
                      {actionId === review.id ? "Saving…" : review.status === "pending" ? "Approve" : "Approve and show"}
                    </Button>
                  )}
                  {review.status === "pending" && (
                    <Button disabled={actionId !== null} onClick={() => void moderate(review, "rejected")} variant="outline">
                      Reject
                    </Button>
                  )}
                  {review.status === "approved" && (
                    <>
                      <Button disabled={actionId !== null} onClick={() => void moderate(review, "hidden")} variant="outline">
                        {actionId === review.id ? "Saving…" : "Hide from the shop"}
                      </Button>
                      <a
                        className="ml-auto text-sm font-semibold text-brand-copper underline underline-offset-4"
                        href={`/products/${review.productSlug}#reviews`}
                        rel="noreferrer"
                        target="_blank"
                      >
                        See it on the shop
                      </a>
                    </>
                  )}
                </div>
              </article>
            </Card>
          ))}
        </div>
      )}

      {pageInfo && pageInfo.pageCount > 1 && (
        <Pagination label="reviews" onPageChange={setPage} page={page} pageSize={pageInfo.limit} total={pageInfo.total} />
      )}
    </div>
  );
}
