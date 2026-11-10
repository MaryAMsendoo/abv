import Image from "next/image";
import Link from "next/link";
import { Rail } from "@/components/storefront/home/Rail";
import type { Product } from "@/types/product";

type NewArrivalsSectionProps = {
  products: Product[];
};

/** "Fresh in": products marked New, as wide cards in a row that slides sideways. */
export function NewArrivalsSection({ products }: NewArrivalsSectionProps) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="new-arrivals-heading" className="py-8 sm:py-10">
      <Rail
        heading={
          <>
            <p className="flex items-center gap-2 text-sm font-medium text-brand-copper">
              <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-brand-copper" />
              Fresh in
            </p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl" id="new-arrivals-heading">
              New arrivals
            </h2>
          </>
        }
        itemClassName="w-[82%] sm:w-[48%] lg:w-[32%]"
        label="New arrivals"
      >
        {products.map((product) => (
          <Link
            className="group relative flex min-h-52 items-end overflow-hidden rounded-lg bg-surface p-5 transition-shadow hover:shadow-[var(--shadow-card)] sm:min-h-60"
            href={`/products/${product.slug}`}
            key={product.id}
            prefetch={false}
          >
            <span className="relative z-10 max-w-[58%]">
              <span className="inline-block rounded-full bg-brand-copper px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-white">
                New
              </span>
              <span className="mt-2 block text-lg font-semibold leading-snug text-foreground group-hover:text-brand-copper">
                {product.name}
              </span>
              <span className="mt-1 line-clamp-2 block text-sm text-muted">{product.description}</span>
            </span>
            <span className="absolute inset-y-0 right-0 block w-1/2">
              <Image
                alt=""
                className="object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                fill
                loading="lazy"
                sizes="(max-width: 639px) 40vw, (max-width: 1023px) 24vw, 16vw"
                src={product.image}
                unoptimized
              />
            </span>
          </Link>
        ))}
      </Rail>
    </section>
  );
}
