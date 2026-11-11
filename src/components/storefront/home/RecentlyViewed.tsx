"use client";

import { useEffect, useState } from "react";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { Rail } from "@/components/storefront/home/Rail";
import { fetchStoreProducts, toProductCard } from "@/services/storefrontApi";
import type { Product } from "@/types/product";

// Product IDs, newest first, kept on this device only.
const KEY = "abv-recently-viewed";
const MAX = 12;

function readIds(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** Remembers that this product was opened (product pages call it). */
export function rememberViewed(productId: string) {
  try {
    const ids = [productId, ...readIds().filter((id) => id !== productId)].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Private browsing or storage turned off: nothing to remember.
  }
}

/**
 * "Recently viewed": what this shopper opened lately, newest first, looked
 * up fresh so prices and stock are current. Hidden until there is something
 * to show.
 */
export function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const ids = readIds().filter((id) => id !== excludeId);
    if (ids.length === 0) return;
    let active = true;
    fetchStoreProducts({ ids, limit: ids.length })
      .then(({ products: found }) => {
        if (!active) return;
        const byId = new Map(found.map((product) => [product.id, product]));
        setProducts(ids.flatMap((id) => (byId.has(id) ? [toProductCard(byId.get(id)!)] : [])));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [excludeId]);

  if (products.length === 0) return null;
  return (
    <section aria-labelledby="recently-viewed-heading" className="py-6 sm:py-8">
      <Rail
        heading={
          <>
            <p className="flex items-center gap-2 text-sm font-medium text-brand-copper">
              <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-brand-copper" />
              Pick up where you left off
            </p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl" id="recently-viewed-heading">
              Recently viewed
            </h2>
          </>
        }
        label="Recently viewed"
      >
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </Rail>
    </section>
  );
}
