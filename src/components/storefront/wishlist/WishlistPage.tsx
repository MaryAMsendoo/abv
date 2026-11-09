"use client";

import { useEffect, useState } from "react";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { useStorefrontState } from "@/context/StorefrontState";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { fetchStoreProducts, toProductCard } from "@/services/storefrontApi";
import { usePublicSettings } from "@/lib/public-settings";
import type { Product } from "@/types/product";

const PRODUCT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Saved products, looked up live in the shop (price, photo, stock), for
 * guests and signed-in customers alike. Saved items that are no longer
 * in the shop are dropped, so the heart count always matches this page.
 */
export function WishlistPage() {
  const { isHydrated, wishlistIds, pruneWishlist } = useStorefrontState();
  const wishlistEnabled = usePublicSettings().wishlist_enabled;
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const savedKey = wishlistIds.join(",");

  useEffect(() => {
    if (!isHydrated) return;
    const ids = savedKey ? savedKey.split(",") : [];
    const valid = ids.filter((id) => PRODUCT_ID.test(id)).slice(0, 50);
    if (valid.length === 0) {
      setProducts([]);
      if (ids.length > 0) pruneWishlist([]);
      return;
    }
    let active = true;
    setError("");
    fetchStoreProducts({ ids: valid, limit: 50 })
      .then((result) => {
        if (!active) return;
        const found = new Map(result.products.map((item) => [item.id, toProductCard(item)]));
        // Keep the order the customer saved them in.
        setProducts(valid.flatMap((id) => (found.has(id) ? [found.get(id)!] : [])));
        if (found.size !== ids.length) pruneWishlist([...found.keys()]);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : "We couldn't load your wishlist.");
      });
    return () => {
      active = false;
    };
  }, [isHydrated, savedKey, pruneWishlist, attempt]);

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Keep the products you love together in one place."
          eyebrow="Saved for later"
          title="Your wishlist"
        />
        {!wishlistEnabled ? (
          <div className="mt-8">
            <EmptyState
              action={<ButtonLink href="/shop" variant="secondary">Explore products</ButtonLink>}
              description="Saving products is switched off for now. Anything you saved is kept for later."
              title="The wishlist is unavailable"
            />
          </div>
        ) : error ? (
          <div className="mt-8">
            <EmptyState
              action={<Button onClick={() => setAttempt((count) => count + 1)} variant="outline">Try again</Button>}
              description={error}
              title="Your wishlist didn't load"
            />
          </div>
        ) : !isHydrated || products === null ? (
          <p aria-busy="true" className="mt-8 text-sm text-muted">
            Loading your saved wishlist…
          </p>
        ) : products.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              action={
                <ButtonLink href="/shop" variant="secondary">
                  Explore products
                </ButtonLink>
              }
              description="Tap the heart on a product to save it here."
              title="Your wishlist is empty"
            />
          </div>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
            {products
              .filter((product) => wishlistIds.includes(product.id))
              .map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
          </ul>
        )}
      </Container>
    </main>
  );
}
