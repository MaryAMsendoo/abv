"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { useStorefrontState } from "@/context/StorefrontState";
import { products } from "@/data/products";
import { formatNaira } from "@/lib/currency";
import { Icon } from "@/components/shared/Icon";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";

export function WishlistPage() {
  const { isHydrated, wishlistIds, backendWishlist, toggleWishlist } =
    useStorefrontState();

  // When signed in, use backend wishlist items (they carry live price + image).
  // When guest, fall back to matching against the static product catalogue.
  const backendLines = useMemo(() => {
    if (!backendWishlist) return null;
    return backendWishlist;
  }, [backendWishlist]);

  const localLines = useMemo(
    () =>
      wishlistIds.flatMap((id) => {
        const product = products.find((entry) => entry.id === id);
        return product ? [product] : [];
      }),
    [wishlistIds],
  );

  const isEmpty = backendLines ? backendLines.length === 0 : localLines.length === 0;

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Keep the products you love together in one place."
          eyebrow="Saved for later"
          title="Your wishlist"
        />
        {!isHydrated ? (
          <p aria-busy="true" className="mt-8 text-sm text-muted">
            Loading your saved wishlist…
          </p>
        ) : isEmpty ? (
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
        ) : backendLines ? (
          // ── Authenticated: render backend wishlist items ──────────────────
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
            {backendLines.map((item) => (
              <li key={item.productId}>
                <article className="group min-w-0">
                  <div className="relative">
                    <Link
                      aria-label={`View ${item.name}`}
                      className="relative block aspect-[4/4.25] overflow-hidden rounded-md bg-surface"
                      href={`/products/${item.slug}`}
                      prefetch={false}
                    >
                      <Image
                        alt={item.imageAlt ?? item.name}
                        className="object-contain p-5 transition-transform duration-300 group-hover:scale-[1.04] sm:p-7"
                        fill
                        sizes="(max-width: 639px) 76vw, (max-width: 1023px) 42vw, (max-width: 1279px) 30vw, 22vw"
                        src={item.imageUrl ?? "/assets/abv-logo.png"}
                        unoptimized
                      />
                    </Link>
                    <button
                      aria-label={`Remove ${item.name} from wishlist`}
                      aria-pressed={true}
                      className="absolute right-3 top-3 inline-flex size-10 items-center justify-center rounded-full bg-white/95 text-foreground shadow-[var(--shadow-card)] transition-colors hover:text-brand-copper"
                      onClick={() => toggleWishlist(item.productId)}
                      type="button"
                    >
                      <Icon
                        className="size-5 fill-brand-copper text-brand-copper"
                        name="heart"
                      />
                    </button>
                  </div>
                  <div className="pt-3">
                    <Link
                      className="text-sm font-semibold text-foreground hover:text-brand-copper"
                      href={`/products/${item.slug}`}
                      prefetch={false}
                    >
                      {item.name}
                    </Link>
                    <div className="mt-1">
                      <span className="text-sm font-semibold text-brand-copper">
                        {formatNaira(Number(item.basePriceKobo) / 100)}
                      </span>
                    </div>
                    {item.categoryName && (
                      <p className="mt-1 text-xs text-muted">
                        {item.categoryName}
                      </p>
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          // ── Guest: render from static product catalogue ────────────────────
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
            {localLines.map((product) => (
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
