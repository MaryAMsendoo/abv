"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { Icon } from "@/components/shared/Icon";
import { RatingBands, RATING_BANDS, ratingBand } from "@/components/admin/reviews/RatingBands";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Pagination, paginate } from "@/components/admin/ui/Pagination";
import { PublishStateBadge } from "@/components/admin/ui/StatusBadges";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { useAdminState } from "@/context/AdminState";
import { products } from "@/data/products";
import type { AdminProductRecord } from "@/data/admin/types";
import type { Product } from "@/types/product";

const PAGE_SIZE = 6;
const ALL = "all";

type RatingRow = {
  product: Product;
  admin: AdminProductRecord | undefined;
};

export function ReviewsPage() {
  const { products: adminProducts } = useAdminState();
  const [term, setTerm] = useState("");
  const [bandId, setBandId] = useState<string>(ALL);
  const [page, setPage] = useState(1);

  const rows = useMemo<RatingRow[]>(
    () =>
      products
        .map((product) => ({
          product,
          admin: adminProducts.find((record) => record.id === product.id),
        }))
        .sort(
          (a, b) =>
            b.product.rating - a.product.rating ||
            a.product.name.localeCompare(b.product.name),
        ),
    [adminProducts],
  );

  const unratedRecords = useMemo(
    () => adminProducts.filter((record) => !products.some((product) => product.id === record.id)),
    [adminProducts],
  );

  const ratings = products.map((product) => product.rating);
  const meanRating = ratings.length
    ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length
    : 0;
  const reviewFieldTotal = products.reduce((sum, product) => sum + product.reviewCount, 0);

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return rows.filter((row) => {
      if (bandId !== ALL && ratingBand(row.product.rating).id !== bandId) return false;
      if (!needle) return true;

      return (
        row.product.name.toLowerCase().includes(needle) ||
        row.product.slug.includes(needle) ||
        (row.admin?.name.toLowerCase().includes(needle) ?? false)
      );
    });
  }, [bandId, rows, term]);

  const visible = paginate(filtered, page, PAGE_SIZE);

  function resetPage() {
    setPage(1);
  }

  function resetFilters() {
    setTerm("");
    setBandId(ALL);
    resetPage();
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Marketing"
        title="Reviews"
        description="Every rating on this page is read straight from the static fields carried on the storefront product records. Nothing is generated, paraphrased, or invented."
      />

      <DataNotice tone="warning">
        There are no review records anywhere in this app. <strong>Rating</strong> and{" "}
        <strong>review count</strong> are static fields written into{" "}
        <code className="rounded bg-white/60 px-1 py-0.5 text-xs">src/data/products.ts</code>, so
        this page can only restate them. No individual customer review exists in this prototype —
        no text, reviewer, or date is stored anywhere — and moderation of review content is
        therefore not possible yet. Do not present any of these numbers as genuine customer
        feedback.
      </DataNotice>

      <StatGrid>
        <StatCard
          hint="Storefront products carrying a static rating field."
          label="Rated products"
          value={String(products.length)}
        />
        <StatCard
          hint="Mean of the static rating fields. A calculation over four numbers, not a survey result."
          label="Mean of ratings"
          value={meanRating.toFixed(2)}
        />
        <StatCard
          hint="Total of the static reviewCount fields. No individual reviews are stored behind them."
          label="Review counts as written"
          value={String(reviewFieldTotal)}
        />
        <StatCard
          hint={`Admin product records with no storefront rating field to map, out of ${adminProducts.length} records.`}
          label="Unmatched admin records"
          value={String(unratedRecords.length)}
        />
      </StatGrid>

      <Card>
        <h2 className="text-lg font-semibold text-foreground">Rating distribution</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Each bar counts <strong>products</strong> whose static rating falls in that band. Per-band
          review volumes are not available, because review records do not exist.
        </p>
        <div className="mt-5">
          <RatingBands ratings={ratings} />
        </div>
      </Card>

      <FilterBar
        onSearchChange={(value) => {
          setTerm(value);
          resetPage();
        }}
        resultLabel={`${filtered.length} of ${rows.length} rated products shown`}
        searchId="review-search"
        searchLabel="Search rated products"
        searchPlaceholder="Product name"
        searchValue={term}
      >
        <Select
          id="band-filter"
          label="Rating band"
          onChange={(event) => {
            setBandId(event.target.value);
            resetPage();
          }}
          value={bandId}
        >
          <option value={ALL}>All bands</option>
          {RATING_BANDS.map((band) => (
            <option key={band.id} value={band.id}>
              {band.label}
            </option>
          ))}
        </Select>
      </FilterBar>

      <DataTable
        caption="Static rating and reviewCount fields on the storefront product records"
        columns={[
          {
            id: "product",
            header: "Product",
            render: (row) => (
              <div className="flex items-center gap-3">
                <img
                  alt=""
                  className="size-11 shrink-0 rounded-md border border-border bg-surface object-contain"
                  src={row.product.image}
                />
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{row.product.name}</p>
                  <p className="truncate text-xs text-muted">/{row.product.slug}</p>
                </div>
              </div>
            ),
          },
          {
            id: "rating",
            header: "Rating",
            cellClass: "tabular-nums",
            render: (row) => (
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Icon className="size-4 shrink-0 text-[#d6b45b]" name="star" />
                {row.product.rating.toFixed(1)}
              </span>
            ),
          },
          {
            id: "reviews",
            header: "Review count field",
            cellClass: "tabular-nums",
            render: (row) => <span className="text-foreground">{row.product.reviewCount}</span>,
          },
          {
            id: "band",
            header: "Band",
            render: (row) => <Badge tone="neutral">{ratingBand(row.product.rating).label}</Badge>,
          },
          {
            id: "record",
            header: "Admin product record",
            render: (row) => {
              if (!row.admin) {
                return <span className="text-muted">No matching admin record</span>;
              }

              return (
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    className="rounded-sm font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                    href={`/admin/products/${row.admin.id}`}
                  >
                    {row.admin.name}
                  </a>
                  <PublishStateBadge state={row.admin.publishState} />
                </div>
              );
            },
          },
        ]}
        emptyState={
          <EmptyState
            description="Clear the search term or choose another band to see every rated product again."
            title="No rated products match those filters"
            action={
              <Button onClick={resetFilters} variant="outline">
                Reset filters
              </Button>
            }
          />
        }
        rowKey={(row) => row.product.id}
        rows={visible}
      />

      <Pagination
        label="rated products"
        onPageChange={setPage}
        page={page}
        pageSize={PAGE_SIZE}
        total={filtered.length}
      />

      <Card>
        <h2 className="text-lg font-semibold text-foreground">Admin records with no rating</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          These exist only in the admin catalogue, so they carry no static rating or review count to
          report.
        </p>
        {unratedRecords.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            Every admin product record currently maps to a storefront product with a rating field.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {unratedRecords.map((record) => (
              <li
                className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm"
                key={record.id}
              >
                <span className="font-semibold text-foreground">{record.name}</span>
                <PublishStateBadge state={record.publishState} />
                <span className="text-xs text-muted">No rating field</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-border px-5 py-4 sm:px-6">
          <h2 className="text-lg font-semibold text-foreground">Review moderation</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Approve, hide, or reply to written reviews.
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <EmptyState
            description="No customer review text, reviewer names, or review dates are stored in this prototype, so there is nothing to approve, hide, or reply to. This card stays empty by design — a moderation list here would have to be fabricated."
            title="No written reviews available to moderate"
          />
        </div>
      </Card>
    </div>
  );
}
