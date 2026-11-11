// Shop filters as they appear in the address bar (?q=&category=&sort=&min=&max=&stock=1&sale=1).

export type SortOption = "newest" | "price-asc" | "price-desc";

export type CatalogFilters = {
  q: string;
  category: string;
  sort: SortOption;
  /** Whole naira, as typed. */
  min: string;
  max: string;
  inStock: boolean;
  /** Only products with a running discount. */
  onSale: boolean;
};

export type CatalogSearchParams = {
  q?: string;
  category?: string;
  sort?: string;
  min?: string;
  max?: string;
  stock?: string;
  sale?: string;
};

export function isSortOption(value: string | undefined): value is SortOption {
  return value === "newest" || value === "price-asc" || value === "price-desc";
}

/** Whole naira from a URL or input; undefined when empty or invalid. */
export function parseNaira(value: string | undefined): number | undefined {
  if (!value || !/^[0-9]{1,9}$/.test(value.trim())) return undefined;
  return Number(value.trim());
}

export function filtersFromSearchParams(params: CatalogSearchParams): CatalogFilters {
  return {
    q: (params.q ?? "").slice(0, 100),
    category: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.category ?? "") ? params.category! : "",
    sort: isSortOption(params.sort) ? params.sort : "newest",
    min: parseNaira(params.min) !== undefined ? params.min!.trim() : "",
    max: parseNaira(params.max) !== undefined ? params.max!.trim() : "",
    inStock: params.stock === "1",
    onSale: params.sale === "1",
  };
}
