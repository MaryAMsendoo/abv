"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { categories } from "@/data/categories";
import { products } from "@/data/products";

type SortOption = "featured" | "price-ascending" | "price-descending" | "rating";

function isSortOption(value: string): value is SortOption {
  return (
    value === "featured" ||
    value === "price-ascending" ||
    value === "price-descending" ||
    value === "rating"
  );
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
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [sort, setSort] = useState<SortOption>("featured");

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const matchingProducts = products.filter((product) => {
      const matchesCategory =
        categoryId === "all" || product.categoryId === categoryId;
      const searchableText =
        `${product.name} ${product.description}`.toLocaleLowerCase();

      return matchesCategory && searchableText.includes(normalizedQuery);
    });

    return [...matchingProducts].sort((first, second) => {
      switch (sort) {
        case "price-ascending":
          return first.price - second.price;
        case "price-descending":
          return second.price - first.price;
        case "rating":
          return second.rating - first.rating;
        default:
          return Number(Boolean(second.featured)) - Number(Boolean(first.featured));
      }
    });
  }, [categoryId, query, sort]);

  const hasActiveFilters = Boolean(query.trim()) || categoryId !== "all";

  function resetFilters() {
    setQuery("");
    setCategoryId("all");
    setSort("featured");
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <div className="mx-auto w-full max-w-[var(--content-width)] px-4 sm:px-6 lg:px-8">
        <PageHeading
          description="Browse our current selection and find something you love."
          eyebrow="Attractions by Vera"
          title="Shop all products"
        />
        <p className="mt-4 text-xs text-muted">
          Prototype preview: products, prices, ratings, and availability are sample data.
        </p>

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
            onChange={(event) => setCategoryId(event.target.value)}
            value={categoryId}
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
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
            <option value="featured">Featured</option>
            <option value="price-ascending">Price: low to high</option>
            <option value="price-descending">Price: high to low</option>
            <option value="rating">Top rated</option>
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
            {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "product" : "products"}
          </p>
        </div>

        {filteredProducts.length > 0 ? (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        ) : (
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
        )}
      </div>
    </main>
  );
}
