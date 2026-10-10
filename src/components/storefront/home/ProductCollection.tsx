import { ProductCard } from "@/components/storefront/home/ProductCard";
import { SectionHeading } from "@/components/storefront/home/SectionHeading";
import type { Product } from "@/types/product";

type ProductCollectionProps = {
  eyebrow: string;
  title: string;
  products: Product[];
  id?: string;
};

export function ProductCollection({
  eyebrow,
  title,
  products,
  id,
}: ProductCollectionProps) {
  return (
    <section aria-labelledby={id} className="py-8 sm:py-10" id={id}>
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        titleId={id ? `${id}-heading` : undefined}
        viewAllHref="/shop"
      />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
        {products.map((product) => (
          <li className="min-w-0" key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
