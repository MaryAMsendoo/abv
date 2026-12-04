"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { QuickAddSheet } from "@/components/storefront/product/QuickAddSheet";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/shared/Icon";
import { useStorefrontState } from "@/context/StorefrontState";
import { usePublicSettings } from "@/lib/public-settings";
import { formatNaira } from "@/lib/currency";
import { saleTimeLeft, soldLabel } from "@/lib/sales";
import type { Product } from "@/types/product";

type ProductCardProps = {
  product: Product;
  /** The first cards on a page: load the photo at once (it's the biggest thing on a phone screen). */
  priority?: boolean;
};

function getDiscount(product: Product) {
  if (!product.compareAtPrice || product.compareAtPrice <= product.price) {
    return undefined;
  }

  return Math.round(
    ((product.compareAtPrice - product.price) / product.compareAtPrice) * 100,
  );
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { wishlistIds, toggleWishlist } = useStorefrontState();
  const wishlistEnabled = usePublicSettings().wishlist_enabled;
  const discount = getDiscount(product);
  const fullStars = Math.round(product.rating);
  const isWishlisted = wishlistIds.includes(product.id);
  // The quick-add sheet mounts on first open, then stays for a quick reopen.
  const [quickAdd, setQuickAdd] = useState<"closed" | "open" | "hidden">("closed");
  const sold = soldLabel(product.soldCount);
  const timeLeft = discount ? saleTimeLeft(product.saleEndsAt) : null;

  return (
    <article className="group min-w-0">
      <div className="relative">
        <Link
          aria-label={`View ${product.name}`}
          className="relative block aspect-[4/4.25] overflow-hidden rounded-md bg-surface"
          href={`/products/${product.slug}`}
          prefetch={false}
        >
          <Image
            alt={product.imageAlt}
            className={`object-contain p-4 transition-[transform,opacity] duration-500 group-hover:scale-[1.04] sm:p-5 ${
              product.hoverImage ? "group-hover:opacity-0" : ""
            }`}
            fetchPriority={priority ? "high" : undefined}
            fill
            loading={priority ? "eager" : "lazy"}
            sizes="(max-width: 639px) 76vw, (max-width: 1023px) 42vw, (max-width: 1279px) 30vw, 22vw"
            src={product.image}
            unoptimized
          />
          {product.hoverImage && (
            <Image
              alt=""
              className="object-contain p-4 opacity-0 transition-opacity duration-500 group-hover:opacity-100 sm:p-5"
              fill
              loading="lazy"
              sizes="(max-width: 639px) 76vw, (max-width: 1023px) 42vw, (max-width: 1279px) 30vw, 22vw"
              src={product.hoverImage}
              unoptimized
            />
          )}
          {product.inStock === false ? (
            <Badge className="absolute left-3 top-3 rounded-sm px-2.5 py-1.5" tone="neutral">
              Sold out
            </Badge>
          ) : product.isNew && !discount ? (
            <Badge className="absolute left-3 top-3 rounded-sm px-2.5 py-1.5" tone="brand">
              New
            </Badge>
          ) : null}
          {discount && product.inStock !== false && (
            <Badge
              aria-label={`${discount}% off`}
              className="absolute left-3 top-3 rounded-sm bg-brand-copper px-2.5 py-1.5 text-white"
              tone="brand"
            >
              -{discount}%
            </Badge>
          )}
        </Link>
        {product.inStock !== false && (
          <button
            aria-label={`Add ${product.name} to cart`}
            className="absolute bottom-3 right-3 inline-flex size-10 items-center justify-center rounded-full border border-border bg-white/95 text-foreground shadow-[var(--shadow-card)] transition-colors hover:border-brand-copper hover:bg-brand-copper hover:text-white"
            onClick={() => setQuickAdd("open")}
            type="button"
          >
            <Icon className="size-5" name="cart" />
          </button>
        )}
        {wishlistEnabled && (
        <button
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className="absolute right-3 top-3 inline-flex size-10 items-center justify-center rounded-full bg-white/95 text-foreground shadow-[var(--shadow-card)] transition-colors hover:text-brand-copper"
          onClick={() => toggleWishlist(product.id)}
          type="button"
        >
          <Icon
            className={`size-5 ${isWishlisted ? "fill-brand-copper text-brand-copper" : ""}`}
            name="heart"
          />
        </button>
        )}
      </div>
      <div className="pt-2.5">
        <Link
          className="line-clamp-1 text-[0.8125rem] font-medium leading-snug text-foreground hover:text-brand-copper"
          href={`/products/${product.slug}`}
          prefetch={false}
          title={product.name}
        >
          {product.name}
        </Link>
        {product.description && (
          <p className="mt-0.5 line-clamp-2 text-[0.6875rem] leading-4 text-muted">{product.description}</p>
        )}
        <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-sm font-semibold text-brand-copper">
            {formatNaira(product.price)}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-[0.6875rem] text-muted line-through">
              {formatNaira(product.compareAtPrice)}
            </span>
          )}
        </div>
        {timeLeft && (
          <p className="mt-1 inline-flex items-center gap-1 rounded-sm bg-brand-copper/10 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-brand-copper">
            Sale · {timeLeft}
          </p>
        )}
        <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
          {product.reviewCount > 0 ? (
            <span
              aria-label={`${product.rating} out of 5 stars, ${product.reviewCount} reviews`}
              className="inline-flex items-center gap-1"
            >
              <span aria-hidden="true" className="tracking-[0.12em] text-[#f49a24]">
                {"★".repeat(fullStars)}
                <span className="text-border">{"★".repeat(5 - fullStars)}</span>
              </span>
              <span className="text-muted">({product.reviewCount})</span>
            </span>
          ) : (
            !sold && <span className="text-muted">No reviews yet</span>
          )}
          {sold && (
            <span className="text-muted">
              {product.reviewCount > 0 && <span aria-hidden="true">· </span>}
              {sold}
            </span>
          )}
        </p>
      </div>
      {quickAdd !== "closed" && (
        <QuickAddSheet onClose={() => setQuickAdd("hidden")} open={quickAdd === "open"} slug={product.slug} />
      )}
    </article>
  );
}
