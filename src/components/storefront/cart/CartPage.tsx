"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { useStorefrontState } from "@/context/StorefrontState";
import { formatNaira } from "@/lib/currency";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";

export function CartPage() {
  const {
    cartItems,
    isHydrated,
    removeFromCart,
    setCartQuantity,
    backendCart,
  } = useStorefrontState();

  // Signed in: the server cart is the source of truth. Guests: the items
  // saved on this device, each carrying the name, photo and price it was
  // added with (the server re-prices everything at checkout).
  const lines = useMemo(() => {
    if (backendCart) {
      return backendCart.items.map((item) => ({
        key: item.variantId,
        productId: item.variantId,
        quantity: item.quantity,
        variants: item.options,
        // Display fields from backend
        name: item.product.name,
        slug: item.product.slug,
        image: item.product.imageUrl ?? "/assets/abv-logo.png",
        imageAlt: item.product.name,
        unitPriceKobo: Number(item.unitPriceKobo),
        availableStock: Number(item.availableQuantity),
      }));
    }

    return cartItems.flatMap((item) => {
      // Items saved before prices were stored can't be shown reliably.
      if (!item.name || !item.slug || item.priceKobo === undefined) return [];
      return [
        {
          key: item.key,
          productId: item.variantId ?? item.productId,
          quantity: item.quantity,
          variants: item.variants,
          name: item.name,
          slug: item.slug,
          image: item.image ?? "/assets/abv-logo.png",
          imageAlt: item.imageAlt ?? item.name,
          unitPriceKobo: item.priceKobo,
          availableStock: item.availableQuantity ?? Infinity,
        },
      ];
    });
  }, [backendCart, cartItems]);

  const subtotal = backendCart
    ? Number(backendCart.subtotalKobo) / 100
    : lines.reduce((sum, line) => sum + (line.unitPriceKobo / 100) * line.quantity, 0);

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Review the products you have selected."
          eyebrow="Your selection"
          title="Shopping cart"
        />
        {!isHydrated ? (
          <p aria-busy="true" className="mt-8 text-sm text-muted">
            Loading your saved cart…
          </p>
        ) : lines.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              action={
                <ButtonLink href="/shop" variant="secondary">
                  Continue shopping
                </ButtonLink>
              }
              description="Products you add to your cart will appear here."
              title="Your cart is empty"
            />
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <ul className="divide-y divide-border border-y border-border">
              {lines.map((item) => (
                <li
                  className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[7rem_minmax(0,1fr)_auto]"
                  key={item.key}
                >
                  <Link
                    aria-label={`View ${item.name}`}
                    className="relative aspect-square overflow-hidden rounded-md bg-surface"
                    href={`/products/${item.slug}`}
                    prefetch={false}
                  >
                    <Image
                      alt={item.imageAlt}
                      className="object-contain p-2"
                      fill
                      sizes="(max-width: 639px) 88px, 112px"
                      src={item.image}
                      unoptimized
                    />
                  </Link>
                  <div className="min-w-0">
                    <Link
                      className="font-semibold text-foreground hover:text-brand-copper"
                      href={`/products/${item.slug}`}
                      prefetch={false}
                    >
                      {item.name}
                    </Link>
                    {Object.entries(item.variants).length > 0 && (
                      <p className="mt-1 text-sm text-muted">
                        {Object.entries(item.variants)
                          .map(([name, value]) => `${name}: ${value}`)
                          .join(" · ")}
                      </p>
                    )}
                    <p className="mt-2 text-sm font-semibold text-brand-copper">
                      {formatNaira(item.unitPriceKobo / 100)}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <div
                        aria-label={`Quantity for ${item.name}`}
                        className="inline-flex h-9 items-center overflow-hidden rounded-md border border-border"
                      >
                        <button
                          aria-label={`Decrease ${item.name} quantity`}
                          className="inline-flex size-9 items-center justify-center hover:bg-surface disabled:text-muted/50"
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            setCartQuantity(item.key, item.quantity - 1)
                          }
                          type="button"
                        >
                          −
                        </button>
                        <span
                          aria-live="polite"
                          className="min-w-8 text-center text-sm"
                        >
                          {item.quantity}
                        </span>
                        <button
                          aria-label={`Increase ${item.name} quantity`}
                          className="inline-flex size-9 items-center justify-center hover:bg-surface disabled:text-muted/50"
                          disabled={item.quantity >= item.availableStock}
                          onClick={() =>
                            setCartQuantity(item.key, item.quantity + 1)
                          }
                          type="button"
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="min-h-9 text-sm text-muted underline-offset-4 hover:text-danger hover:underline"
                        onClick={() => removeFromCart(item.key)}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <p className="col-start-2 text-right text-sm font-semibold text-foreground sm:col-start-auto sm:pt-1">
                    {formatNaira((item.unitPriceKobo / 100) * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>

            <aside
              aria-labelledby="order-summary-heading"
              className="rounded-lg border border-border bg-surface-subtle p-5 sm:p-6"
            >
              <h2
                className="text-lg font-semibold text-foreground"
                id="order-summary-heading"
              >
                Order summary
              </h2>
              <dl className="mt-5 grid gap-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Subtotal</dt>
                  <dd className="font-medium text-foreground">
                    {formatNaira(subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Delivery fee</dt>
                  <dd className="font-medium text-foreground">
                    Calculated at checkout
                  </dd>
                </div>
                <div className="mt-2 flex justify-between gap-4 border-t border-border pt-4 text-base">
                  <dt className="font-semibold text-foreground">Subtotal</dt>
                  <dd className="font-semibold text-foreground">
                    {formatNaira(subtotal)}
                  </dd>
                </div>
              </dl>
              <ButtonLink className="mt-6 w-full" href="/checkout" variant="secondary">
                Continue to checkout
              </ButtonLink>
              <ButtonLink
                className="mt-3 w-full"
                href="/shop"
                variant="outline"
              >
                Continue shopping
              </ButtonLink>
            </aside>
          </div>
        )}
      </Container>
    </main>
  );
}
