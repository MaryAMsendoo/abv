"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Pagination, paginate } from "@/components/admin/ui/Pagination";
import { useAdminState } from "@/context/AdminState";
import { formatDate } from "@/data/admin/format";
import type { AdminPromotionRecord } from "@/data/admin/types";

const PAGE_SIZE = 6;
const ALL = "all";

const CHANNEL_LABEL: Record<AdminPromotionRecord["channel"], string> = {
  banner: "Banner",
  "product-badge": "Product badge",
  newsletter: "Newsletter",
};

const UNDEFINED_RULES = [
  "Discount stacking — no rule decides whether two campaigns combine.",
  "Scheduling semantics — the dates below are stored labels; nothing starts or stops a campaign.",
  "Eligibility — no rule says which customer, product, or basket a promotion applies to.",
  "Storefront application — no banner, badge, or newsletter reads these records when it renders.",
];

export function PromotionsPage() {
  const { promotions, togglePromotionActive } = useAdminState();
  const [term, setTerm] = useState("");
  const [channel, setChannel] = useState<string>(ALL);
  const [status, setStatus] = useState<string>(ALL);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return promotions.filter((promotion) => {
      if (channel !== ALL && promotion.channel !== channel) return false;
      if (status !== ALL && String(promotion.active) !== status) return false;
      if (!needle) return true;

      return (
        promotion.title.toLowerCase().includes(needle) ||
        promotion.note.toLowerCase().includes(needle) ||
        (promotion.couponCode?.toLowerCase().includes(needle) ?? false)
      );
    });
  }, [channel, promotions, status, term]);

  const visible = paginate(filtered, page, PAGE_SIZE);

  function resetPage() {
    setPage(1);
  }

  function resetFilters() {
    setTerm("");
    setChannel(ALL);
    setStatus(ALL);
    resetPage();
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Marketing"
        title="Promotions"
        description="List the locally stored promotion records, see which coupon code each one references, and pause or resume a record. Nothing here defines how a campaign is delivered."
      />

      <DataNotice>
        Promotion records live in this admin session only. Toggling one changes no storefront
        banner, product badge, or newsletter creative, and it changes no checkout pricing.
      </DataNotice>

      <FilterBar
        onSearchChange={(value) => {
          setTerm(value);
          resetPage();
        }}
        resultLabel={`${filtered.length} of ${promotions.length} promotion records match`}
        searchId="promotion-search"
        searchLabel="Search promotions"
        searchPlaceholder="Title, coupon code, or note"
        searchValue={term}
      >
        <Select
          id="channel-filter"
          label="Channel"
          onChange={(event) => {
            setChannel(event.target.value);
            resetPage();
          }}
          value={channel}
        >
          <option value={ALL}>All channels</option>
          <option value="banner">Banner</option>
          <option value="product-badge">Product badge</option>
          <option value="newsletter">Newsletter</option>
        </Select>
        <Select
          id="status-filter"
          label="Record status"
          onChange={(event) => {
            setStatus(event.target.value);
            resetPage();
          }}
          value={status}
        >
          <option value={ALL}>Any status</option>
          <option value="true">Active</option>
          <option value="false">Paused</option>
        </Select>
      </FilterBar>

      <DataTable
        caption="Promotion records held in the admin session"
        columns={[
          {
            id: "title",
            header: "Promotion",
            render: (promotion) => (
              <div className="min-w-0">
                <p className="font-semibold text-foreground">{promotion.title}</p>
                <p className="text-xs text-muted">{promotion.id}</p>
              </div>
            ),
          },
          {
            id: "channel",
            header: "Channel",
            render: (promotion) => (
              <Badge tone="brand">{CHANNEL_LABEL[promotion.channel]}</Badge>
            ),
          },
          {
            id: "coupon",
            header: "Coupon code",
            render: (promotion) =>
              promotion.couponCode ? (
                <Badge tone="neutral">{promotion.couponCode}</Badge>
              ) : (
                <span className="text-muted">None linked</span>
              ),
          },
          {
            id: "window",
            header: "Window",
            render: (promotion) => (
              <span className="whitespace-nowrap text-foreground">
                {formatDate(promotion.startsAt)} &ndash; {formatDate(promotion.endsAt)}
              </span>
            ),
          },
          {
            id: "status",
            header: "Status",
            render: (promotion) => (
              <Badge tone={promotion.active ? "success" : "neutral"}>
                {promotion.active ? "Active" : "Paused"}
              </Badge>
            ),
          },
          {
            id: "note",
            header: "What the record says",
            cellClass: "max-w-[24rem] text-muted",
            render: (promotion) => promotion.note,
          },
          {
            id: "actions",
            header: "Actions",
            headerClass: "text-right",
            cellClass: "text-right",
            render: (promotion) => (
              <button
                className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                onClick={() => togglePromotionActive(promotion.id)}
                type="button"
              >
                {promotion.active ? "Pause record" : "Set active"}
              </button>
            ),
          },
        ]}
        emptyState={
          <EmptyState
            description="Clear the search term or choose another channel to see the rest of the records."
            title="No promotion records match those filters"
            action={
              <Button onClick={resetFilters} variant="outline">
                Reset filters
              </Button>
            }
          />
        }
        rowKey={(promotion) => promotion.id}
        rows={visible}
      />

      <Pagination
        label="promotion records"
        onPageChange={setPage}
        page={page}
        pageSize={PAGE_SIZE}
        total={filtered.length}
      />

      <Card>
        <h2 className="text-lg font-semibold text-foreground">
          Rules this view deliberately does not assume
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Promotion campaigns appear in the project documentation and in the admin navigation, but
          their business rules were never agreed. Until they are, each record is a titled note with
          a channel, an optional coupon code, a date window, and an active flag. The open questions:
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {UNDEFINED_RULES.map((rule) => (
            <li
              className="rounded-md border border-border bg-surface-subtle px-4 py-3 text-sm leading-6 text-muted"
              key={rule}
            >
              {rule}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
