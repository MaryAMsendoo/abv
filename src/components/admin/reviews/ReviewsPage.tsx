"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { Pagination } from "@/components/admin/ui/Pagination";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import {
  fetchAdminReviews,
  moderateAdminReview,
  type AdminProductReview,
  type ReviewPage,
  type ReviewStatus,
} from "@/services/reviewsApi";
import { formatDate } from "@/data/admin/format";

const ALL = "all";

function statusLabel(status: ReviewStatus) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function ReviewsPage() {
  const [status, setStatus] = useState<ReviewStatus | typeof ALL>(ALL);
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ReviewPage<AdminProductReview> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    fetchAdminReviews({
      status: status === ALL ? undefined : status,
      q: term.trim() || undefined,
      page,
    })
      .then((data) => {
        if (active) setResult(data);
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
  }, [page, status, term]);

  async function moderate(reviewId: string, nextStatus: "approved" | "rejected" | "hidden") {
    setActionId(reviewId);
    setError("");
    setNotice("");
    try {
      await moderateAdminReview(reviewId, { status: nextStatus });
      setNotice(`Review ${nextStatus}.`);
      const data = await fetchAdminReviews({
        status: status === ALL ? undefined : status,
        q: term.trim() || undefined,
        page,
      });
      setResult(data);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The review could not be moderated.",
      );
    } finally {
      setActionId(null);
    }
  }

  const reviews = result?.reviews ?? [];
  const pageInfo = result?.page;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Marketing"
        title="Reviews"
        description="Review customer feedback and approve, reject, or hide reviews. Only approved reviews appear on the storefront."
      />

      <DataNotice>
        Review totals and ratings are calculated from submitted reviews. Customers may edit or
        delete their own review only while it is pending moderation.
      </DataNotice>

      <StatGrid>
        <StatCard
          hint="Reviews matching the current status filter and search."
          label="Matching reviews"
          value={String(pageInfo?.total ?? 0)}
        />
        <StatCard
          hint="Review records on the current page."
          label="Current page"
          value={`${reviews.length}${pageInfo ? ` of ${pageInfo.total}` : ""}`}
        />
      </StatGrid>

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="review-search"
            label="Search reviews"
            onChange={(event) => {
              setTerm(event.target.value);
              setPage(1);
            }}
            placeholder="Product, reviewer, or review text"
            type="search"
            value={term}
          />
          <Select
            id="review-status"
            label="Review status"
            onChange={(event) => {
              setStatus(event.target.value as ReviewStatus | typeof ALL);
              setPage(1);
            }}
            value={status}
          >
            <option value={ALL}>All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="hidden">Hidden</option>
          </Select>
        </div>
      </Card>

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

      {loading ? (
        <Card>
          <p aria-live="polite" className="text-sm text-muted">Loading reviews…</p>
        </Card>
      ) : reviews.length === 0 ? (
        <EmptyState
          description="Try another search or status filter. Newly submitted reviews will appear here as pending."
          title="No reviews match these filters"
        />
      ) : (
        <div className="grid gap-4">
          {reviews.map((review) => (
            <Card key={review.id}>
              <article className="grid gap-4">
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
                    <Badge tone={review.status === "approved" ? "success" : "neutral"}>
                      {statusLabel(review.status)}
                    </Badge>
                  </div>
                </header>

                {review.title && (
                  <h2 className="font-semibold text-foreground">{review.title}</h2>
                )}
                <p className="whitespace-pre-wrap text-sm leading-6 text-muted">{review.body}</p>

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  {review.status !== "approved" && (
                    <Button
                      disabled={actionId !== null}
                      onClick={() => void moderate(review.id, "approved")}
                      variant="secondary"
                    >
                      {actionId === review.id ? "Saving…" : "Approve"}
                    </Button>
                  )}
                  {review.status === "pending" && (
                    <Button
                      disabled={actionId !== null}
                      onClick={() => void moderate(review.id, "rejected")}
                      variant="outline"
                    >
                      Reject
                    </Button>
                  )}
                  {review.status === "approved" && (
                    <Button
                      disabled={actionId !== null}
                      onClick={() => void moderate(review.id, "hidden")}
                      variant="outline"
                    >
                      Hide from storefront
                    </Button>
                  )}
                </div>
              </article>
            </Card>
          ))}
        </div>
      )}

      {pageInfo && pageInfo.pageCount > 1 && (
        <Pagination
          label="reviews"
          onPageChange={setPage}
          page={page}
          pageSize={pageInfo.limit}
          total={pageInfo.total}
        />
      )}
    </div>
  );
}
