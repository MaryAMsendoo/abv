"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { categories } from "@/data/categories";
import { products } from "@/data/products";
import { formatNaira } from "@/lib/currency";
import type { Product } from "@/types/product";

type ProductDetailsProps = {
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

export function ProductDetails({ product }: ProductDetailsProps) {
  const category = categories.find((item) => item.id === product.categoryId);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        (product.variants ?? []).map((variant) => [
          variant.name,
          variant.options[0] ?? "",
        ]),
      ),
  );
  const [notice, setNotice] = useState("");
  const [isWishlisted, setIsWishlisted] = useState(false);
  const discount = getDiscount(product);
  const relatedProducts = products.filter(
    (item) => item.id !== product.id && item.categoryId === product.categoryId,
  );
  const stars = Math.round(product.rating);

  function updateVariant(name: string, value: string) {
    setSelectedVariants((current) => ({ ...current, [name]: value }));
    setNotice("");
  }

  function announcePrototypeAction(action: "cart" | "checkout") {
    const variantDescription = Object.entries(selectedVariants)
      .map(([name, value]) => `${name}: ${value}`)
      .join(", ");
    const selection = variantDescription ? ` (${variantDescription})` : "";

    if (action === "checkout") {
      setNotice("Checkout is a prototype flow and is not connected yet.");
      return;
    }

    setNotice(
      `${quantity} × ${product.name}${selection} selected. Cart is a prototype and is not persisted yet.`,
    );
  }

  return (
    <main className="flex-1" id="main-content">
      <div className="mx-auto w-full max-w-[var(--content-width)] px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm">
          <ol className="flex flex-wrap items-center gap-2 text-muted">
            <li>
              <Link className="hover:text-brand-copper" href="/">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                className="hover:text-brand-copper"
                href={category ? `/shop?category=${category.slug}` : "/shop"}
                prefetch={false}
              >
                {category?.name ?? "Shop"}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)] lg:gap-12">
          <div className="relative aspect-square overflow-hidden rounded-lg bg-surface">
            {discount && (
              <Badge
                className="absolute left-4 top-4 z-10 rounded-sm px-3 py-1.5 text-white"
                tone="brand"
              >
                -{discount}%
              </Badge>
            )}
            <Image
              alt={product.imageAlt}
              className="object-contain p-8 sm:p-12"
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 60vw"
              src={product.image}
            />
          </div>

          <section aria-labelledby="product-title" className="lg:pt-2">
            {product.isNew && (
              <Badge className="mb-3 bg-surface text-foreground">New arrival</Badge>
            )}
            <h1
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
              id="product-title"
            >
              {product.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <p
                aria-label={`${product.rating} out of 5 stars`}
                className="flex items-center gap-1 text-sm"
              >
                <span aria-hidden="true" className="tracking-[0.12em] text-[#f49a24]">
                  {"★".repeat(stars)}
                  <span className="text-border">{"★".repeat(5 - stars)}</span>
                </span>
                <span className="sr-only">{product.rating} out of 5 stars</span>
              </p>
              <a
                className="text-sm text-muted underline-offset-4 hover:text-brand-copper hover:underline"
                href="#reviews"
              >
                {product.reviewCount} reviews
              </a>
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-lg font-semibold text-brand-copper">
                {formatNaira(product.price)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-sm text-muted line-through">
                  {formatNaira(product.compareAtPrice)}
                </span>
              )}
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">{product.description}</p>
            <p className="mt-4 text-xs leading-5 text-muted">
              Prototype preview: product information, prices, and ratings are sample data.
            </p>

            {product.variants?.map((variant) => (
              <fieldset className="mt-6" key={variant.name}>
                <legend className="mb-3 text-sm font-medium text-foreground">
                  {variant.name}:{" "}
                  <span className="font-normal text-muted">
                    {selectedVariants[variant.name]}
                  </span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {variant.options.map((option) => {
                    const selected = selectedVariants[variant.name] === option;

                    return (
                      <button
                        aria-pressed={selected}
                        className={`min-h-10 min-w-10 rounded-md border px-3 text-sm transition-colors ${
                          selected
                            ? "border-brand-copper bg-brand-copper text-white"
                            : "border-border bg-white text-foreground hover:border-brand-copper"
                        }`}
                        key={option}
                        onClick={() => updateVariant(variant.name, option)}
                        type="button"
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <div
                aria-label="Quantity"
                className="inline-flex h-11 items-center overflow-hidden rounded-md border border-border"
              >
                <button
                  aria-label="Decrease quantity"
                  className="inline-flex size-11 items-center justify-center hover:bg-surface disabled:cursor-not-allowed disabled:text-muted/50"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  type="button"
                >
                  −
                </button>
                <span aria-live="polite" className="min-w-9 text-center text-sm">
                  {quantity}
                </span>
                <button
                  aria-label="Increase quantity"
                  className="inline-flex size-11 items-center justify-center hover:bg-surface"
                  onClick={() => setQuantity((current) => current + 1)}
                  type="button"
                >
                  +
                </button>
              </div>
              <Button
                className="min-w-36 flex-1 sm:flex-none"
                onClick={() => announcePrototypeAction("cart")}
                variant="secondary"
              >
                Add to cart
              </Button>
              <Button
                aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                aria-pressed={isWishlisted}
                className="size-11 min-h-11 px-0"
                onClick={() => {
                  setIsWishlisted((current) => !current);
                  setNotice(
                    isWishlisted
                      ? "Removed from your prototype wishlist."
                      : "Added to your prototype wishlist. This is not persisted yet.",
                  );
                }}
                variant="outline"
              >
                <Icon
                  className={`size-5 ${isWishlisted ? "fill-brand-copper text-brand-copper" : ""}`}
                  name="heart"
                />
              </Button>
            </div>
            <Button
              className="mt-3 w-full sm:w-auto"
              onClick={() => announcePrototypeAction("checkout")}
            >
              Buy now
            </Button>
            <p aria-live="polite" className="mt-3 min-h-6 text-sm text-brand-copper">
              {notice}
            </p>
          </section>
        </div>

        {relatedProducts.length > 0 && (
          <section aria-labelledby="related-products" className="mt-14 border-t border-border pt-10 sm:mt-16">
            <div className="mb-5">
              <p className="text-sm font-medium text-brand-copper">You may also like</p>
              <h2
                className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
                id="related-products"
              >
                More from {category?.name ?? "our collection"}
              </h2>
            </div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3">
              {relatedProducts.map((relatedProduct) => (
                <li key={relatedProduct.id}>
                  <ProductCard product={relatedProduct} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <span className="sr-only" id="reviews">
          Reviews shown here are sample product ratings.
        </span>
      </div>
    </main>
  );
}
