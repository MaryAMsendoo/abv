"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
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
    draft.inStock;

  function resetFilters() {
    const cleared: CatalogFilters = { q: "", category: "", sort: draft.sort, min: "", max: "", inStock: false };
    setDraft(cleared);
    setFilters(cleared);
  }

  const countLabel = loading
    ? "Loading products…"
    : `${products.length}${nextCursor ? "+" : ""} ${products.length === 1 && !nextCursor ? "product" : "products"}${
        filters.q.trim() ? ` for “${filters.q.trim()}”` : ""
      }`;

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
          className="sticky z-20 -mx-4 mt-5 grid gap-4 border-y border-border bg-surface-subtle p-4 shadow-[var(--shadow-popover)] sm:-mx-6 sm:grid-cols-2 sm:p-5 lg:-mx-8 lg:grid-cols-4 lg:items-end"
          style={{ top: "var(--store-header-height)" }}
        >
          <Input
            autoComplete="off"
            id="product-search"
            label={fixedCategory ? `Search ${fixedCategory.name}` : "Search products"}
            onChange={(event) => update({ q: event.target.value })}
            placeholder="Name, material, brand…"
            type="search"
            value={draft.q}
          />
          {!fixedCategory && (
            <Select
              id="product-category"
              label="Category"
              onChange={(event) => update({ category: event.target.value }, true)}
              value={draft.category}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </Select>
          )}
          <Select
            id="product-sort"
            label="Sort by"
            onChange={(event) => {
              if (isSortOption(event.target.value)) update({ sort: event.target.value }, true);
            }}
            value={draft.sort}
          >
            <option value="newest">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </Select>
          <fieldset className="grid gap-1">
            <legend className="mb-1 text-sm font-medium text-foreground">Price (₦)</legend>
            <div className="grid grid-cols-2 gap-2">
              <input
                aria-label="Minimum price in naira"
                className="min-h-11 w-full rounded-md border border-border bg-white px-3 text-sm"
                id="product-min-price"
                inputMode="numeric"
                onChange={(event) => update({ min: event.target.value.replace(/[^0-9]/g, "") })}
                placeholder="Min"
                value={draft.min}
              />
              <input
                aria-label="Maximum price in naira"
                className="min-h-11 w-full rounded-md border border-border bg-white px-3 text-sm"
                id="product-max-price"
                inputMode="numeric"
                onChange={(event) => update({ max: event.target.value.replace(/[^0-9]/g, "") })}
                placeholder="Max"
                value={draft.max}
              />
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:col-span-2 lg:col-span-4">
            <label className="inline-flex min-h-11 items-center gap-2 text-sm text-foreground">
              <input
                checked={draft.inStock}
                className="size-4 accent-brand-copper"
                id="product-in-stock"
                onChange={(event) => update({ inStock: event.target.checked }, true)}
                type="checkbox"
              />
              In stock only
            </label>
            {hasActiveFilters && (
              <button
                className="min-h-11 px-1 text-sm font-medium text-brand-copper underline-offset-4 hover:underline"
                onClick={resetFilters}
                type="button"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>

        <p aria-live="polite" className="mb-5 mt-7 text-sm text-muted">
          {countLabel}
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
              {products.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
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
