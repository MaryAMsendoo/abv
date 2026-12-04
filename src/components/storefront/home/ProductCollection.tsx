import Link from "next/link";
import { Icon } from "@/components/shared/Icon";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { Rail } from "@/components/storefront/home/Rail";
import type { Product } from "@/types/product";

type ProductCollectionProps = {
  eyebrow: string;
  title: string;
  products: Product[];
  id?: string;
  viewAllHref?: string;
  /** How many of the first cards load their photo at once (the first section on the page). */
  priorityCount?: number;
};

/** A homepage product section: one row that slides sideways. */
export function ProductCollection({ eyebrow, title, products, id, viewAllHref = "/shop", priorityCount = 0 }: ProductCollectionProps) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={id ? `${id}-heading` : undefined} className="py-6 sm:py-8" id={id}>
      <Rail
        actions={
          <Link
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand-copper hover:underline"
            href={viewAllHref}
            prefetch={false}
          >
            See all
            <Icon className="size-4" name="arrow-right" />
          </Link>
        }
        heading={
          <>
            <p className="flex items-center gap-2 text-sm font-medium text-brand-copper">
              <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-brand-copper" />
              {eyebrow}
            </p>
            <h2
              className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
              id={id ? `${id}-heading` : undefined}
            >
              {title}
            </h2>
          </>
        }
        label={title}
      >
        {products.map((product, index) => (
          <ProductCard key={product.id} priority={index < priorityCount} product={product} />
        ))}
      </Rail>
    </section>
  );
}
