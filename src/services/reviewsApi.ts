import { api } from "@/lib/api";

export type ReviewStatus = "pending" | "approved" | "rejected" | "hidden";

/** A customer's photo on a review; `url` loads through the API, which checks who may see it. */
export type ReviewPhoto = { id: string; url: string };

export type CustomerReview = {
  id: string;
  productId: string;
  rating: number;
  title: string | null;
  body: string;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  photos?: ReviewPhoto[];
};

export type PublicProductReview = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  reviewerName: string;
  createdAt: string;
  photos?: ReviewPhoto[];
};

export type AdminProductReview = CustomerReview & {
  productName: string;
  productSlug: string;
  reviewerName: string;
};

export type ReviewPage<T> = {
  reviews: T[];
  page: { page: number; limit: number; total: number; pageCount: number };
};

export async function fetchProductReviews(
  productId: string,
  page = 1,
): Promise<ReviewPage<PublicProductReview>> {
  const query = new URLSearchParams({ page: String(page), limit: "10" });
  return api<ReviewPage<PublicProductReview>>(
    `/products/${encodeURIComponent(productId)}/reviews?${query.toString()}`,
  );
}

export async function fetchCustomerProductReview(
  productId: string,
): Promise<CustomerReview | null> {
  const { review } = await api<{ review: CustomerReview | null }>(
    `/account/reviews/${encodeURIComponent(productId)}`,
  );
  return review;
}

export async function submitProductReview(
  productId: string,
  input: { rating: number; title?: string; body: string },
): Promise<CustomerReview> {
  const { review } = await api<{ review: CustomerReview }>(
    `/products/${encodeURIComponent(productId)}/reviews`,
    { method: "POST", body: JSON.stringify(input) },
  );
  return review;
}

export async function updateCustomerReview(
  reviewId: string,
  input: { rating: number; title?: string; body: string },
): Promise<CustomerReview> {
  const { review } = await api<{ review: CustomerReview }>(
    `/account/reviews/${encodeURIComponent(reviewId)}`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
  return review;
}

export async function deleteCustomerReview(reviewId: string): Promise<void> {
  await api<void>(`/account/reviews/${encodeURIComponent(reviewId)}`, {
    method: "DELETE",
  });
}

export async function fetchAdminReviews(params: {
  status?: ReviewStatus;
  q?: string;
  page?: number;
}): Promise<ReviewPage<AdminProductReview> & { statusCounts?: Record<ReviewStatus, number> }> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: "20",
  });
  if (params.status) query.set("status", params.status);
  if (params.q) query.set("q", params.q);
  return api<ReviewPage<AdminProductReview> & { statusCounts?: Record<ReviewStatus, number> }>(
    `/admin/reviews?${query.toString()}`,
  );
}

export async function moderateAdminReview(
  reviewId: string,
  input: { status: "approved" | "rejected" | "hidden"; note?: string },
): Promise<CustomerReview> {
  const { review } = await api<{ review: CustomerReview }>(
    `/admin/reviews/${encodeURIComponent(reviewId)}/moderation`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
  return review;
}

/** Adds a photo to your own review while it waits for approval (up to 3). */
export async function addReviewPhoto(reviewId: string, file: File): Promise<ReviewPhoto> {
  const body = new FormData();
  body.append("image", file);
  const { image } = await api<{ image: ReviewPhoto }>(`/account/reviews/${encodeURIComponent(reviewId)}/photos`, {
    method: "POST",
    body,
  });
  return { id: image.id, url: image.url };
}

export async function removeReviewPhoto(reviewId: string, photoId: string): Promise<void> {
  await api(`/account/reviews/${encodeURIComponent(reviewId)}/photos/${encodeURIComponent(photoId)}`, {
    method: "DELETE",
  });
}
