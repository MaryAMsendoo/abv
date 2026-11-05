"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { categories as defaultCategories } from "@/data/categories";
import {
  fetchStoreCategories,
  fetchStoreProducts,
  type PublicCategory,
} from "@/services/storefrontApi";
import type { Product } from "@/types/product";

type BackendSort = "newest" | "price_asc" | "price_desc";
type SortOption = "newest" | "price-ascending" | "price-descending";

function toBackendSort(s: SortOption): BackendSort {
  if (s === "price-ascending") return "price_asc";
  if (s === "price-descending") return "price_desc";
  return "newest";
}

function isSortOption(value: string): value is SortOption {
  return value === "newest" || value === "price-ascending" || value === "price-descending";
}

function apiToProduct(p: {
  id: string;
  name: string;
  slug: string;
  description: string;
  startingPriceNaira: number;
  primaryImage: { url: string; altText: string } | null;
  category: { id: string; name: string; slug: string };
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isNew: boolean;
}): Product {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    categoryId: p.category.id,
    price: p.startingPriceNaira,
    image: p.primaryImage?.url ?? "/assets/abv-logo.png",
    imageAlt: p.primaryImage?.altText ?? p.name,
    rating: p.rating,
    reviewCount: p.reviewCount,
    featured: p.isFeatured,
    isNew: p.isNew,
  };
}

type ShopCatalogProps = {
  initialCategory: string;
  initialQuery: string;
};

export function ShopCatalog({
  initialCategory,
  initialQuery,
}: ShopCatalogProps) {
  const [query, setQuery] = useState(initialQuery);
  const [categorySlug, setCategorySlug] = useState(initialCategory === "all" ? "" : initialCategory);
  const [sort, setSort] = useState<SortOption>("newest");

  const [catalogCategories, setCatalogCategories] = useState<PublicCategory[]>(
    defaultCategories.map((c) => ({ ...c, description: "", isVisible: true })),
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  // Load categories once
  useEffect(() => {
    fetchStoreCategories()
      .then((cats) => {
        if (cats.length > 0) setCatalogCategories(cats);
      })
      .catch(() => {})
      .finally(() => setCategoriesLoaded(true));
  }, []);

  // Reload products whenever filters change
  const loadProducts = useCallback(
    async (cursor?: string) => {
      const isInitial = !cursor;
      if (isInitial) setLoading(true);
      else setLoadingMore(true);

      try {
        const result = await fetchStoreProducts({
          search: query.trim() || undefined,
          category: categorySlug || undefined,
          sort: toBackendSort(sort),
          limit: 20,
          cursor,
        });

        const mapped = result.products.map(apiToProduct);

        if (isInitial) {
          setProducts(mapped);
        } else {
          setProducts((prev) => [...prev, ...mapped]);
        }
        setNextCursor(result.nextCursor);
      } catch {
        if (isInitial) setProducts([]);
      } finally {
        if (isInitial) setLoading(false);
        else setLoadingMore(false);
      }
    },
    [query, categorySlug, sort],
  );

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const hasActiveFilters = Boolean(query.trim()) || Boolean(categorySlug);

  function resetFilters() {
    setQuery("");
    setCategorySlug("");
    setSort("newest");
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <div className="mx-auto w-full max-w-[var(--content-width)] px-4 sm:px-6 lg:px-8">
        <PageHeading
          description="Browse our verified collections and latest seasonal drops."
          eyebrow="Attractions by Vera"
          title="Shop all products"
        />
        <section
          aria-label="Product filters"
          className="sticky z-20 -mx-4 mt-5 grid gap-4 border-y border-border bg-surface-subtle p-4 shadow-[var(--shadow-popover)] sm:-mx-6 sm:grid-cols-2 sm:p-5 lg:-mx-8 lg:grid-cols-[minmax(14rem,1.5fr)_minmax(12rem,1fr)_minmax(12rem,1fr)_auto] lg:items-end"
          style={{ top: "var(--store-header-height)" }}
        >
          <Input
            autoComplete="off"
            id="product-search"
            label="Search products"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or description"
            type="search"
            value={query}
          />
          <Select
            id="product-category"
            label="Category"
            onChange={(event) => setCategorySlug(event.target.value)}
            value={categorySlug}
          >
            <option value="">All categories</option>
            {catalogCategories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </Select>
          <Select
            id="product-sort"
            label="Sort by"
            onChange={(event) => {
              if (isSortOption(event.target.value)) {
                setSort(event.target.value);
              }
            }}
            value={sort}
          >
            <option value="newest">Newest first</option>
            <option value="price-ascending">Price: low to high</option>
            <option value="price-descending">Price: high to low</option>
          </Select>
          {hasActiveFilters && (
            <button
              className="min-h-11 justify-self-start px-1 text-sm font-medium text-brand-copper underline-offset-4 hover:underline lg:justify-self-end"
              onClick={resetFilters}
              type="button"
            >
              Clear filters
            </button>
          )}
        </section>

        <div
          aria-live="polite"
          className="mb-5 mt-7 flex items-center justify-between gap-4"
        >
          <p className="text-sm text-muted">
            {loading
              ? "Loading products…"
              : categoriesLoaded
                ? `${products.length} ${products.length === 1 ? "product" : "products"}${nextCursor ? "+" : ""}`
                : `${products.length} ${products.length === 1 ? "product" : "products"}`}
          </p>
        </div>

        {!loading && products.length === 0 ? (
          <EmptyState
            action={
              hasActiveFilters ? (
                <Button
                  onClick={resetFilters}
                  variant="outline"
                >
                  Clear filters
                </Button>
              ) : undefined
            }
            description="Try another search or choose a different category."
            title="No products found"
          />
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>

            {nextCursor && (
              <div className="mt-10 flex justify-center">
                <Button
                  disabled={loadingMore}
                  onClick={() => void loadProducts(nextCursor)}
                  variant="outline"
                >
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
