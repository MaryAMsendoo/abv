"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/shared/Icon";
import { PageHeading } from "@/components/ui/PageHeading";
import { ProductGridSkeleton } from "@/components/storefront/home/ProductCardSkeleton";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import {
  fetchStoreProducts,
  toProductCard,
  type ProductSort,
  type PublicCategory,
} from "@/services/storefrontApi";
import type { Product } from "@/types/product";
import { isSortOption, parseNaira, type CatalogFilters, type SortOption } from "@/lib/catalog-filters";

const BACKEND_SORT: Record<SortOption, ProductSort> = {
  newest: "newest",
  "price-asc": "price_asc",
  "price-desc": "price_desc",
};

const SEARCH_DELAY_MS = 350;

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const compactSelect =
  "min-h-11 rounded-full border border-border bg-white px-4 pr-8 text-sm text-foreground hover:border-brand-copper focus:border-brand-copper focus:outline-none";
const priceInput =
  "min-h-11 w-24 rounded-full border border-border bg-white px-3 text-sm tabular-nums focus:border-brand-copper focus:outline-none";

function pill(selected: boolean): string {
  return `min-h-10 rounded-full border px-4 text-sm transition-colors ${
    selected
      ? "border-brand-copper bg-brand-copper text-white"
      : "border-border bg-white text-foreground hover:border-brand-copper"
  }`;
}

type ShopCatalogProps = {
  initial: CatalogFilters;
  categories: PublicCategory[];
  /** On a category page the category is fixed and becomes the heading. */
  fixedCategory?: PublicCategory;
};

/** Keeps the address bar in step with the filters, so a search can be shared or refreshed. */
function syncUrl(filters: CatalogFilters, fixedCategory: boolean) {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (!fixedCategory && filters.category) params.set("category", filters.category);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (parseNaira(filters.min) !== undefined) params.set("min", filters.min.trim());
  if (parseNaira(filters.max) !== undefined) params.set("max", filters.max.trim());
  if (filters.inStock) params.set("stock", "1");
  if (filters.onSale) params.set("sale", "1");
  const query = params.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
}

export function ShopCatalog({ initial, categories, fixedCategory }: ShopCatalogProps) {
  // What the shopper is typing, and the filters actually applied (typing is
  // applied after a short pause so each keystroke isn't a request).
  const [draft, setDraft] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const [products, setProducts] = useState<Product[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetCloseRef = useRef<HTMLButtonElement>(null);

  // The filter sheet: focus its close button, stop the page scrolling
  // behind it, and close it with Escape.
  useEffect(() => {
    if (!sheetOpen) return;
    sheetCloseRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheetOpen]);

  useEffect(() => {
    const timer = setTimeout(() => setFilters(draft), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft]);

  const minPrice = parseNaira(filters.min);
  const maxPrice = parseNaira(filters.max);
  const priceRangeInvalid = minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice;

  const loadProducts = useCallback(
    async (cursor?: string) => {
      if (priceRangeInvalid) {
        setProducts([]);
        setNextCursor(null);
        setLoading(false);
        return;
      }
      const requestId = ++latestRequest.current;
      if (cursor) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const result = await fetchStoreProducts({
          search: filters.q.trim() || undefined,
          category: (fixedCategory?.slug ?? filters.category) || undefined,
          sort: BACKEND_SORT[filters.sort],
          minPrice,
          maxPrice,
          inStock: filters.inStock,
          onSale: filters.onSale,
          limit: 24,
          cursor,
        });
        // A slower, older request must not overwrite a newer one.
        if (requestId !== latestRequest.current) return;
        const mapped = result.products.map(toProductCard);
        setProducts((previous) => (cursor ? [...previous, ...mapped] : mapped));
        setNextCursor(result.nextCursor);
      } catch (loadError) {
        if (requestId !== latestRequest.current) return;
        if (!cursor) setProducts([]);
        setError(loadError instanceof Error ? loadError.message : "We couldn't load products. Try again.");
      } finally {
        if (requestId === latestRequest.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [filters, fixedCategory, minPrice, maxPrice, priceRangeInvalid],
  );

  useEffect(() => {
    syncUrl(filters, Boolean(fixedCategory));
    void loadProducts();
  }, [filters, fixedCategory, loadProducts]);

  function update(changes: Partial<CatalogFilters>, immediate = false) {
    const next = { ...draft, ...changes };
    setDraft(next);
    if (immediate) setFilters(next);
  }

  const hasActiveFilters =
    Boolean(draft.q.trim()) ||
    (!fixedCategory && Boolean(draft.category)) ||
    Boolean(draft.min.trim()) ||
    Boolean(draft.max.trim()) ||
    draft.inStock ||
    draft.onSale;

  function resetFilters() {
    const cleared: CatalogFilters = { q: "", category: "", sort: draft.sort, min: "", max: "", inStock: false, onSale: false };
    setDraft(cleared);
    setFilters(cleared);
  }

  const sortLabel = SORT_OPTIONS.find((option) => option.value === draft.sort)?.label ?? "";
  const categoryName = categories.find((category) => category.slug === draft.category)?.name;
  const minLabel = draft.min.trim() ? `₦${Number(draft.min).toLocaleString("en-NG")}` : "";
  const maxLabel = draft.max.trim() ? `₦${Number(draft.max).toLocaleString("en-NG")}` : "";
  const chips: { key: string; label: string; clear: () => void }[] = [
    ...(!fixedCategory && draft.category
      ? [{ key: "category", label: categoryName ?? draft.category, clear: () => update({ category: "" }, true) }]
      : []),
    ...(minLabel || maxLabel
      ? [{
          key: "price",
          label: minLabel && maxLabel ? `${minLabel} – ${maxLabel}` : minLabel ? `From ${minLabel}` : `Up to ${maxLabel}`,
          clear: () => update({ min: "", max: "" }, true),
        }]
      : []),
    ...(draft.inStock ? [{ key: "stock", label: "In stock", clear: () => update({ inStock: false }, true) }] : []),
    ...(draft.onSale ? [{ key: "sale", label: "On sale", clear: () => update({ onSale: false }, true) }] : []),
    ...(draft.sort !== "newest" ? [{ key: "sort", label: sortLabel, clear: () => update({ sort: "newest" }, true) }] : []),
  ];
  const activeCount = chips.length;

  // No product counts on show; screen readers still hear how many loaded.
  const searchLabel = filters.q.trim() ? `Results for “${filters.q.trim()}”` : "";
  const spokenCount = loading
    ? "Loading products…"
    : `${products.length}${nextCursor ? "+" : ""} ${products.length === 1 && !nextCursor ? "product" : "products"}`;

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <div className="mx-auto w-full max-w-[var(--content-width)] px-4 sm:px-6 lg:px-8">
        <PageHeading
          description={
            fixedCategory
              ? fixedCategory.description || `Everything in ${fixedCategory.name}.`
              : "Search, filter and sort everything in the store."
          }
          eyebrow={fixedCategory ? "Category" : "Attractions by Vera"}
          title={fixedCategory ? fixedCategory.name : "Shop all products"}
        />
        <section
          aria-label="Product filters"
          className="sticky z-20 -mx-4 mt-5 border-y border-border bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
          style={{ top: "var(--store-header-height)" }}
        >
          <div className="flex items-center gap-2 lg:gap-3">
            <label className="sr-only" htmlFor="product-search">
              {fixedCategory ? `Search ${fixedCategory.name}` : "Search products"}
            </label>
            <div className="relative min-w-0 flex-1">
              <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" name="search" />
              <input
                autoComplete="off"
                className="min-h-11 w-full rounded-full border border-border bg-surface-subtle pl-9 pr-4 text-sm focus:border-brand-copper focus:bg-white focus:outline-none"
                enterKeyHint="search"
                id="product-search"
                onChange={(event) => update({ q: event.target.value })}
                placeholder={fixedCategory ? `Search ${fixedCategory.name}` : "Search products"}
                type="search"
                value={draft.q}
              />
            </div>

            {/* Phones and tablets: everything else lives in a sheet. */}
            <button
              aria-expanded={sheetOpen}
              aria-haspopup="dialog"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-brand-copper lg:hidden"
              onClick={() => setSheetOpen(true)}
              type="button"
            >
              <Icon className="size-4" name="layers" />
              Filters
              {activeCount > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-brand-copper text-xs text-white tabular-nums">
                  {activeCount}
                </span>
              )}
            </button>

            {/* Large screens: one compact row. */}
            <div className="hidden items-center gap-3 lg:flex">
              {!fixedCategory && (
                <select
                  aria-label="Category"
                  className={compactSelect}
                  id="product-category"
                  onChange={(event) => update({ category: event.target.value }, true)}
                  value={draft.category}
                >
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
              <div className="flex items-center gap-1.5">
                <input
                  aria-label="Minimum price in naira"
                  className={priceInput}
                  id="product-min-price"
                  inputMode="numeric"
                  onChange={(event) => update({ min: event.target.value.replace(/[^0-9]/g, "") })}
                  placeholder="₦ Min"
                  value={draft.min}
                />
                <span aria-hidden="true" className="text-muted">–</span>
                <input
                  aria-label="Maximum price in naira"
                  className={priceInput}
                  id="product-max-price"
                  inputMode="numeric"
                  onChange={(event) => update({ max: event.target.value.replace(/[^0-9]/g, "") })}
                  placeholder="₦ Max"
                  value={draft.max}
                />
              </div>
              <label className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-sm text-foreground">
                <input
                  checked={draft.inStock}
                  className="size-4 accent-brand-copper"
                  id="product-in-stock"
                  onChange={(event) => update({ inStock: event.target.checked }, true)}
                  type="checkbox"
                />
                In stock
              </label>
              <label className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-sm text-foreground">
                <input
                  checked={draft.onSale}
                  className="size-4 accent-brand-copper"
                  id="product-on-sale"
                  onChange={(event) => update({ onSale: event.target.checked }, true)}
                  type="checkbox"
                />
                On sale
              </label>
              <select
                aria-label="Sort by"
                className={compactSelect}
                id="product-sort"
                onChange={(event) => {
                  if (isSortOption(event.target.value)) update({ sort: event.target.value }, true);
                }}
                value={draft.sort}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {chips.length > 0 && (
            <ul aria-label="Active filters" className="mt-3 flex gap-2 overflow-x-auto pb-0.5">
              {chips.map((chip) => (
                <li className="shrink-0" key={chip.key}>
                  <button
                    aria-label={`Remove filter: ${chip.label}`}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-brand-copper/10 px-3 text-xs font-semibold text-brand-copper hover:bg-brand-copper/15"
                    onClick={chip.clear}
                    type="button"
                  >
                    {chip.label}
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
              {chips.length > 1 && (
                <li className="shrink-0">
                  <button
                    className="inline-flex min-h-8 items-center px-2 text-xs font-semibold text-muted underline underline-offset-4 hover:text-foreground"
                    onClick={resetFilters}
                    type="button"
                  >
                    Clear all
                  </button>
                </li>
              )}
            </ul>
          )}
        </section>

        {sheetOpen && (
          <div aria-labelledby="filters-title" aria-modal="true" className="fixed inset-0 z-50 lg:hidden" role="dialog">
            <button
              aria-label="Close filters"
              className="absolute inset-0 bg-black/40"
              onClick={() => setSheetOpen(false)}
              tabIndex={-1}
              type="button"
            />
            <div className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold text-foreground" id="filters-title">
                  Filter and sort
                </h2>
                <button
                  aria-label="Close filters"
                  className="grid size-10 place-items-center rounded-full text-xl text-foreground hover:bg-surface"
                  onClick={() => setSheetOpen(false)}
                  ref={sheetCloseRef}
                  type="button"
                >
                  ×
                </button>
              </div>

              <div className="grid gap-6 overflow-y-auto px-5 py-5">
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-foreground">Sort by</legend>
                  <div className="flex flex-wrap gap-2">
                    {SORT_OPTIONS.map((option) => (
                      <button
                        aria-pressed={draft.sort === option.value}
                        className={pill(draft.sort === option.value)}
                        key={option.value}
                        onClick={() => update({ sort: option.value }, true)}
                        type="button"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {!fixedCategory && categories.length > 0 && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold text-foreground">Category</legend>
                    <div className="flex flex-wrap gap-2">
                      <button
                        aria-pressed={!draft.category}
                        className={pill(!draft.category)}
                        onClick={() => update({ category: "" }, true)}
                        type="button"
                      >
                        All
                      </button>
                      {categories.map((category) => (
                        <button
                          aria-pressed={draft.category === category.slug}
                          className={pill(draft.category === category.slug)}
                          key={category.id}
                          onClick={() => update({ category: category.slug }, true)}
                          type="button"
                        >
                          {category.name}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}

                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-foreground">Price (₦)</legend>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <input
                      aria-label="Minimum price in naira"
                      className="min-h-11 w-full rounded-md border border-border px-3 text-sm"
                      inputMode="numeric"
                      onChange={(event) => update({ min: event.target.value.replace(/[^0-9]/g, "") })}
                      placeholder="Min"
                      value={draft.min}
                    />
                    <span aria-hidden="true" className="text-muted">–</span>
                    <input
                      aria-label="Maximum price in naira"
                      className="min-h-11 w-full rounded-md border border-border px-3 text-sm"
                      inputMode="numeric"
                      onChange={(event) => update({ max: event.target.value.replace(/[^0-9]/g, "") })}
                      placeholder="Max"
                      value={draft.max}
                    />
                  </div>
                </fieldset>

                <label className="flex min-h-11 items-center justify-between gap-4 text-sm font-semibold text-foreground">
                  In stock only
                  <input
                    checked={draft.inStock}
                    className="size-5 accent-brand-copper"
                    onChange={(event) => update({ inStock: event.target.checked }, true)}
                    type="checkbox"
                  />
                </label>
                <label className="flex min-h-11 items-center justify-between gap-4 text-sm font-semibold text-foreground">
                  On sale only
                  <input
                    checked={draft.onSale}
                    className="size-5 accent-brand-copper"
                    onChange={(event) => update({ onSale: event.target.checked }, true)}
                    type="checkbox"
                  />
                </label>
              </div>

              <div className="flex gap-3 border-t border-border px-5 py-4" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
                <Button className="flex-1" disabled={!hasActiveFilters} onClick={resetFilters} variant="outline">
                  Clear all
                </Button>
                <Button className="flex-1" onClick={() => setSheetOpen(false)}>
                  Show results
                </Button>
              </div>
            </div>
          </div>
        )}

        <p aria-live="polite" className={searchLabel ? "mb-5 mt-7 text-sm text-muted" : "mt-7"}>
          {searchLabel}
          <span className="sr-only">{loading ? "Loading products…" : ` ${spokenCount}`}</span>
        </p>

        {priceRangeInvalid ? (
          <EmptyState
            description="The minimum price is higher than the maximum. Change one of them."
            title="Check the price range"
          />
        ) : error && products.length === 0 ? (
          <EmptyState
            action={<Button onClick={() => void loadProducts()} variant="outline">Try again</Button>}
            description={error}
            title="Products didn't load"
          />
        ) : loading && products.length === 0 ? (
          <ProductGridSkeleton className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4" />
        ) : !loading && products.length === 0 ? (
          <EmptyState
            action={
              hasActiveFilters ? (
                <Button onClick={resetFilters} variant="outline">
                  Clear filters
                </Button>
              ) : undefined
            }
            description={
              hasActiveFilters
                ? "Try fewer words, a wider price range, or another category."
                : "New pieces are being added. Check back soon."
            }
            title="No products found"
          />
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product, index) => (
                <li key={product.id}>
                  <ProductCard priority={index < 2} product={product} />
                </li>
              ))}
            </ul>

            {nextCursor && (
              <div className="mt-10 flex justify-center">
                <Button disabled={loadingMore} onClick={() => void loadProducts(nextCursor)} variant="outline">
                  {loadingMore ? "Loading…" : "Load more products"}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
