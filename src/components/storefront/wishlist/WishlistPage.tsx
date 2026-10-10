"use client";

import { useMemo } from "react";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { useStorefrontState } from "@/context/StorefrontState";
import { products } from "@/data/products";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";

export function WishlistPage() {
  const { isHydrated, wishlistIds } = useStorefrontState();
  const wishlistProducts = useMemo(
    () =>
      wishlistIds.flatMap((id) => {
        const product = products.find((entry) => entry.id === id);
        return product ? [product] : [];
      }),
    [wishlistIds],
  );

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Keep the products you love together in one place."
          eyebrow="Saved for later"
          title="Your wishlist"
        />
        <p className="mt-4 text-xs text-muted">
          Prototype preview: wishlist data is saved only in this browser.
        </p>

        {!isHydrated ? (
          <p aria-busy="true" className="mt-8 text-sm text-muted">
            Loading your saved wishlist…
          </p>
        ) : wishlistProducts.length === 0 ? (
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
            {wishlistProducts.map((product) => (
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
