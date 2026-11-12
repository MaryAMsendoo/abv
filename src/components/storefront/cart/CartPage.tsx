"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { useStorefrontState } from "@/context/StorefrontState";
import { usePublicSettings } from "@/lib/public-settings";
import { formatNaira } from "@/lib/currency";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeading } from "@/components/ui/PageHeading";
import { fetchStoreProducts, toProductCard, type PublicProductSummary } from "@/services/storefrontApi";
import type { Product } from "@/types/product";

type CartLine = {
  key: string;
  productId: string;
  quantity: number;
  variants: Record<string, string>;
  name: string;
  slug: string;
  image: string;
  imageAlt: string;
  unitPriceKobo: number;
  availableStock: number;
  /** No longer sold (choice switched off or product hidden), as opposed to sold out. */
  unavailable: boolean;
};

const SUGGESTION_COUNT = 8;

// Promises the store keeps (see ServiceHighlights and the cancellation rules).
const REASSURANCES: { icon: IconName; label: string }[] = [
  { icon: "shield", label: "Secure payment with Paystack" },
  { icon: "package", label: "Delivery across Nigeria" },
  { icon: "check", label: "Free cancellation until we accept your order" },
];

export function CartPage() {
  const { cartItems, cartReady: isHydrated, removeFromCart, removeManyFromCart, setCartQuantity, backendCart } =
    useStorefrontState();

  // Signed in: the server cart is the source of truth. Guests: the items
  // saved on this device, each carrying the name, photo and price it was
  // added with (the server re-prices everything at checkout).
  const lines = useMemo<CartLine[]>(() => {
    if (backendCart) {
      return backendCart.items.map((item) => ({
        key: item.variantId,
        productId: item.product.id,
        quantity: item.quantity,
        variants: item.options,
        name: item.product.name,
        slug: item.product.slug,
        image: item.product.imageUrl ?? "/assets/abv-logo.png",
        imageAlt: item.product.name,
        unitPriceKobo: Number(item.unitPriceKobo),
        availableStock: Number(item.availableQuantity),
        unavailable: item.unavailable === true,
      }));
    }

    return cartItems.flatMap((item) => {
      // Items saved before prices were stored can't be shown reliably.
      if (!item.name || !item.slug || item.priceKobo === undefined) return [];
      return [
        {
          key: item.key,
          productId: item.productId,
          quantity: item.quantity,
          variants: item.variants,
          name: item.name,
          slug: item.slug,
          image: item.image ?? "/assets/abv-logo.png",
          imageAlt: item.imageAlt ?? item.name,
          unitPriceKobo: item.priceKobo,
          availableStock: item.availableQuantity ?? Infinity,
          unavailable: false,
        },
      ];
    });
  }, [backendCart, cartItems]);

  // The cart's products as the shop sees them now: their category (for
  // "Similar") and whether any of them sold out since a guest added them.
  const productIds = useMemo(() => [...new Set(lines.map((line) => line.productId))].sort(), [lines]);
  const productKey = productIds.join(",");
  const [current, setCurrent] = useState<Map<string, PublicProductSummary>>(new Map());
  const [suggestions, setSuggestions] = useState<Product[]>([]);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;
    const ids = productKey ? productKey.split(",") : [];

    (async () => {
      const inCart = ids.length > 0 ? (await fetchStoreProducts({ ids, limit: 50 })).products : [];
      if (!active) return;
      setCurrent(new Map(inCart.map((product) => [product.id, product])));

      // "You may also like": first from the cart's categories, then the newest pieces.
      const categories = [...new Set(inCart.map((product) => product.category.slug))].slice(0, 2);
      const batches = await Promise.all([
        ...categories.map((category) => fetchStoreProducts({ category, inStock: true, limit: 12 })),
        fetchStoreProducts({ inStock: true, sort: "newest", limit: 12 }),
      ]);
      if (!active) return;
      const seen = new Set(ids);
      const picked: Product[] = [];
      for (const product of batches.flatMap((batch) => batch.products)) {
        if (seen.has(product.id)) continue;
        seen.add(product.id);
        picked.push(toProductCard(product));
        if (picked.length === SUGGESTION_COUNT) break;
      }
      setSuggestions(picked);
    })().catch(() => {
      // Suggestions are extra: the cart works without them.
    });

    return () => {
      active = false;
    };
  }, [isHydrated, productKey]);

  const soldOut = lines.filter(
    (line) => line.availableStock <= 0 || current.get(line.productId)?.inStock === false,
  );
  const soldOutKeys = new Set(soldOut.map((line) => line.key));
  const available = lines.filter((line) => !soldOutKeys.has(line.key));
  const tooMany = available.filter((line) => line.quantity > line.availableStock);
  const subtotal = available.reduce((sum, line) => sum + (line.unitPriceKobo / 100) * line.quantity, 0);
  const itemCount = available.reduce((sum, line) => sum + line.quantity, 0);
  const blocked = soldOut.length > 0 || tooMany.length > 0;
  const freeFrom = usePublicSettings().free_delivery_from_naira;

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description={
            lines.length > 0
              ? `${itemCount} ${itemCount === 1 ? "item" : "items"} ready to order.`
              : "Products you add will appear here."
          }
          eyebrow="Your selection"
          title="Shopping cart"
        />

        {!isHydrated ? (
          <div aria-busy="true" className="mt-8 grid gap-5" role="status">
            <span className="sr-only">Loading your saved cart…</span>
            {[0, 1].map((row) => (
              <div aria-hidden="true" className="flex animate-pulse gap-4 motion-reduce:animate-none" key={row}>
                <div className="size-24 shrink-0 rounded-md bg-surface sm:size-28" />
                <div className="flex-1 pt-1">
                  <div className="h-3.5 w-1/2 rounded bg-surface" />
                  <div className="mt-2.5 h-3 w-1/4 rounded bg-surface" />
                  <div className="mt-4 h-8 w-28 rounded bg-surface" />
                </div>
              </div>
            ))}
          </div>
        ) : lines.length === 0 ? (
          <EmptyCart />
        ) : (
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="grid gap-8">
              {available.length > 0 && (
                <ul className="divide-y divide-border border-y border-border">
                  {available.map((item) => (
                    <CartRow item={item} key={item.key} onQuantity={setCartQuantity} onRemove={removeFromCart} />
                  ))}
                </ul>
              )}

              {soldOut.length > 0 && (
                <section
                  aria-labelledby="sold-out-heading"
                  className="rounded-lg border border-border bg-surface-subtle p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-semibold text-foreground" id="sold-out-heading">
                      {soldOut.some((line) => line.unavailable) ? "Can't be ordered" : "Sold out"} ({soldOut.length})
                    </h2>
                    <button
                      className="min-h-9 rounded-full border border-border bg-white px-4 text-sm font-medium text-foreground hover:border-danger hover:text-danger"
                      onClick={() => removeManyFromCart(soldOut.map((line) => line.key))}
                      type="button"
                    >
                      Remove all
                    </button>
                  </div>
                  <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                    {soldOut.map((item) => {
                      const category = current.get(item.productId)?.category;
                      return (
                        <li className="grid gap-2" key={item.key}>
                          <Link
                            aria-label={`${item.name} (${item.unavailable ? "no longer available" : "sold out"})`}
                            className="relative block aspect-square overflow-hidden rounded-md bg-surface"
                            href={`/products/${item.slug}`}
                            prefetch={false}
                          >
                            <Image
                              alt=""
                              className="object-contain p-2 opacity-60 grayscale"
                              fill
                              sizes="(max-width: 639px) 30vw, 140px"
                              src={item.image}
                              unoptimized
                            />
                            <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-xs font-medium text-white">
                              {item.unavailable ? "Unavailable" : "Sold out"}
                            </span>
                          </Link>
                          <Link
                            className="inline-flex min-h-8 items-center justify-center gap-1 rounded-full border border-border bg-white px-2 text-xs font-medium text-foreground hover:border-brand-copper hover:text-brand-copper"
                            href={category ? `/categories/${category.slug}` : "/shop"}
                            prefetch={false}
                          >
                            Similar
                            <Icon className="size-3.5" name="arrow-right" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-4 text-xs text-muted">
                    {soldOut.some((line) => line.unavailable)
                      ? "These sold out or stopped being sold since you added them, so they can't be ordered."
                      : "These sold out after you added them, so they can't be ordered."}
                  </p>
                </section>
              )}
            </div>

            <aside
              aria-labelledby="order-summary-heading"
              className="rounded-lg border border-border bg-surface-subtle p-5 sm:p-6 lg:sticky lg:top-24"
            >
              <h2 className="text-lg font-semibold text-foreground" id="order-summary-heading">
                Order summary
              </h2>
              <dl className="mt-5 grid gap-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">
                    Items ({itemCount})
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">{formatNaira(subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Delivery fee</dt>
                  <dd className="font-medium text-foreground">
                    {freeFrom > 0 && subtotal >= freeFrom ? <span className="text-success">Free</span> : "Calculated at checkout"}
                  </dd>
                </div>
                <div className="mt-2 flex justify-between gap-4 border-t border-border pt-4 text-base">
                  <dt className="font-semibold text-foreground">Subtotal</dt>
                  <dd className="font-semibold text-foreground tabular-nums">{formatNaira(subtotal)}</dd>
                </div>
              </dl>
              {freeFrom > 0 && available.length > 0 && <FreeDeliveryGoal freeFrom={freeFrom} subtotal={subtotal} />}
              {blocked && (
                <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="status">
                  {soldOut.length > 0
                    ? "Remove the items that can't be ordered to continue."
                    : "Lower the quantity where it says how many are left to continue."}
                </p>
              )}
              {blocked || available.length === 0 ? (
                <Button className="mt-6 w-full" disabled variant="secondary">
                  Continue to checkout
                </Button>
              ) : (
                <ButtonLink className="mt-6 w-full" href="/checkout" variant="secondary">
                  Continue to checkout
                </ButtonLink>
              )}
              <ButtonLink className="mt-3 w-full" href="/shop" variant="outline">
                Continue shopping
              </ButtonLink>
              <ul className="mt-6 grid gap-2.5 border-t border-border pt-5">
                {REASSURANCES.map((item) => (
                  <li className="flex items-center gap-2.5 text-xs text-muted" key={item.label}>
                    <Icon className="size-4 shrink-0 text-success" name={item.icon} />
                    {item.label}
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        )}

        {isHydrated && suggestions.length > 0 && (
          <section aria-labelledby="suggestions-heading" className="mt-14 border-t border-border pt-10">
            <p className="flex items-center gap-2 text-sm font-medium text-brand-copper">
              <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-brand-copper" />
              {lines.length > 0 ? "Goes well with your cart" : "Start here"}
            </p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl" id="suggestions-heading">
              You may also like
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {suggestions.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </main>
  );
}

function EmptyCart() {
  return (
    <div className="mt-8 flex flex-col items-center gap-4 rounded-lg border border-dashed border-border px-6 py-10 text-center sm:flex-row sm:text-left">
      <span className="grid size-16 shrink-0 place-items-center rounded-full bg-surface text-muted">
        <Icon className="size-7" name="cart" />
      </span>
      <div className="flex-1">
        <h2 className="text-lg font-semibold text-foreground">Your cart is empty</h2>
        <p className="mt-1 text-sm text-muted">Add your favourite pieces and they&apos;ll wait for you here.</p>
      </div>
      <ButtonLink href="/categories" variant="secondary">
        Browse categories
      </ButtonLink>
    </div>
  );
}

function CartRow({
  item,
  onQuantity,
  onRemove,
}: {
  item: CartLine;
  onQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
}) {
  const options = Object.entries(item.variants);
  const tooMany = item.quantity > item.availableStock;
  const fewLeft = Number.isFinite(item.availableStock) && item.availableStock <= 5;

  return (
    <li className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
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
        {options.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-1.5">
            {options.map(([name, value]) => (
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted" key={name}>
                {name}: <span className="font-medium text-foreground">{value}</span>
              </span>
            ))}
          </p>
        )}
        <p className="mt-2 text-sm font-semibold text-brand-copper">{formatNaira(item.unitPriceKobo / 100)}</p>
        {(tooMany || fewLeft) && (
          <p className={`mt-1 text-xs font-medium ${tooMany ? "text-danger" : "text-amber-700"}`}>
            {tooMany
              ? `Only ${item.availableStock} left. Lower the quantity to continue.`
              : `Only ${item.availableStock} left`}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div
            aria-label={`Quantity for ${item.name}`}
            className="inline-flex h-9 items-center overflow-hidden rounded-md border border-border"
          >
            <button
              aria-label={`Decrease ${item.name} quantity`}
              className="inline-flex size-9 items-center justify-center hover:bg-surface disabled:text-muted/50"
              disabled={item.quantity <= 1}
              onClick={() => onQuantity(item.key, item.quantity - 1)}
              type="button"
            >
              −
            </button>
            <span aria-live="polite" className="min-w-8 text-center text-sm tabular-nums">
              {item.quantity}
            </span>
            <button
              aria-label={`Increase ${item.name} quantity`}
              className="inline-flex size-9 items-center justify-center hover:bg-surface disabled:text-muted/50"
              disabled={item.quantity >= item.availableStock}
              onClick={() => onQuantity(item.key, item.quantity + 1)}
              type="button"
            >
              +
            </button>
          </div>
          <button
            className="min-h-9 text-sm text-muted underline-offset-4 hover:text-danger hover:underline"
            onClick={() => onRemove(item.key)}
            type="button"
          >
            Remove
          </button>
        </div>
      </div>
      <p className="col-start-2 text-right text-sm font-semibold text-foreground tabular-nums sm:col-start-auto sm:pt-1">
        {formatNaira((item.unitPriceKobo / 100) * item.quantity)}
      </p>
    </li>
  );
}

/** "Add ₦8,500 more for free delivery", with a bar that fills up. */
function FreeDeliveryGoal({ freeFrom, subtotal }: { freeFrom: number; subtotal: number }) {
  const reached = subtotal >= freeFrom;
  const progress = Math.min(100, Math.round((subtotal / freeFrom) * 100));
  return (
    <div className={`mt-5 rounded-md border p-3 ${reached ? "border-success/30 bg-success/5" : "border-border bg-white"}`}>
      <p className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Icon className={`size-4 shrink-0 ${reached ? "text-success" : "text-brand-copper"}`} name={reached ? "check" : "package"} />
        {reached ? (
          "You get free delivery."
        ) : (
          <span>
            Add <span className="font-semibold text-brand-copper">{formatNaira(freeFrom - subtotal)}</span> more for free delivery
          </span>
        )}
      </p>
      <div
        aria-label="Progress towards free delivery"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={progress}
        className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface"
        role="progressbar"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${reached ? "bg-success" : "bg-brand-copper"}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
