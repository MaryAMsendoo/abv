import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatNaira } from "@/lib/currency";
import type { Product } from "@/types/product";

type ProductCardProps = {
  product: Product;
};

function getDiscount(product: Product) {
  if (!product.compareAtPrice || product.compareAtPrice <= product.price) {
    return undefined;
  }

  return Math.round(
    ((product.compareAtPrice - product.price) / product.compareAtPrice) * 100,
  );
}

export function ProductCard({ product }: ProductCardProps) {
  const discount = getDiscount(product);
  const fullStars = Math.round(product.rating);

  return (
    <article className="group min-w-0">
      <Link
        aria-label={`View ${product.name}`}
        className="relative block aspect-[4/4.25] overflow-hidden rounded-md bg-surface"
        href={`/products/${product.slug}`}
        prefetch={false}
      >
        <Image
          alt={product.imageAlt}
          className="object-contain p-5 transition-transform duration-300 group-hover:scale-[1.04] sm:p-7"
          fill
          sizes="(max-width: 639px) 76vw, (max-width: 1023px) 42vw, (max-width: 1279px) 30vw, 22vw"
          src={product.image}
        />
        {discount && (
          <Badge
            aria-label={`${discount}% off`}
            className="absolute left-3 top-3 rounded-sm bg-brand-copper px-2.5 py-1.5 text-white"
            tone="brand"
          >
            -{discount}%
          </Badge>
        )}
        {product.isNew && (
          <Badge className="absolute right-3 top-3 bg-white/90 text-foreground">
            New
          </Badge>
        )}
      </Link>
      <div className="pt-3">
        <Link
          className="text-sm font-semibold text-foreground hover:text-brand-copper"
          href={`/products/${product.slug}`}
          prefetch={false}
        >
          {product.name}
        </Link>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-semibold text-brand-copper">
            {formatNaira(product.price)}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-xs text-muted line-through">
              {formatNaira(product.compareAtPrice)}
            </span>
          )}
        </div>
        <p
          aria-label={`${product.rating} out of 5 stars, ${product.reviewCount} reviews`}
          className="mt-1.5 flex items-center gap-1 text-xs"
        >
          <span aria-hidden="true" className="tracking-[0.12em] text-[#f49a24]">
            {"★".repeat(fullStars)}
            <span className="text-border">{"★".repeat(5 - fullStars)}</span>
          </span>
          <span className="text-muted">({product.reviewCount})</span>
        </p>
      </div>
    </article>
  );
}
