"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useStorefrontState } from "@/context/StorefrontState";
import { formatNaira } from "@/lib/currency";
import { choose, initialSelection, pricesDiffer, valueState, variantFor, type Selection } from "@/lib/variant-picker";
import { fetchProductDetail, type PublicProductDetail } from "@/services/storefrontApi";

/**
 * Add to cart from a product card: loads the product, lets the shopper pick
 * colour and size with the same rules as the product page, and adds it
 * without leaving the page.
 */
export function QuickAddSheet({ slug, open, onClose }: { slug: string; open: boolean; onClose: () => void }) {
  const { addToCart } = useStorefrontState();
  const toast = useToast();
  const [detail, setDetail] = useState<PublicProductDetail | null>(null);
  const [loadError, setLoadError] = useState("");
  const [selection, setSelection] = useState<Selection>({});
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!open || detail) return;
    let active = true;
    fetchProductDetail(slug)
      .then((product) => {
        if (!active) return;
        if (!product) {
          setLoadError("This item isn't available any more.");
          return;
        }
        setDetail(product);
        setSelection(initialSelection(product.optionGroups, product.variants));
      })
      .catch(() => active && setLoadError("This item didn't load. Please try again."));
    return () => {
      active = false;
    };
  }, [open, slug, detail]);

  const variant = detail ? variantFor(detail.variants, selection) : undefined;
  const stock = variant ? Number(variant.availableQuantity) : 0;
  const photoGroup = detail?.images.find((image) => image.option)?.option?.group;
  const leadGroup = photoGroup ?? detail?.optionGroups[0]?.name ?? "";
  const photo =
    (photoGroup && detail?.images.find((image) => image.option?.group === photoGroup && image.option.value === selection[photoGroup])) ||
    detail?.images.find((image) => image.isPrimary) ||
    detail?.images[0];
  const price = variant ? Number(variant.priceKobo) : Number(detail?.priceKobo ?? 0);
  const regular = variant ? Number(variant.regularPriceKobo) : Number(detail?.regularPriceKobo ?? 0);

  function pick(group: string, value: string) {
    if (!detail) return;
    const next = choose(detail.variants, selection, group, value, leadGroup);
    setSelection(next);
    const nextVariant = variantFor(detail.variants, next);
    if (nextVariant) setQuantity((q) => Math.max(1, Math.min(q, Number(nextVariant.availableQuantity))));
    setNotice("");
  }

  async function add() {
    if (!detail || !variant || stock <= 0) return;
    setAdding(true);
    setNotice("");
    try {
      await addToCart(detail.id, quantity, selection, variant.id, {
        name: detail.name,
        slug: detail.slug,
        image: photo?.url ?? "/assets/abv-logo.png",
        imageAlt: photo?.altText || detail.name,
        priceKobo: price,
        availableQuantity: stock,
      });
      toast(`${quantity} × ${detail.name} added to your cart.`, {
        tone: "success",
        action: { label: "View cart", href: "/cart" },
      });
      onClose();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "This didn't go into your cart. Please try again.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <Modal onClose={onClose} open={open} size="md" title={detail?.name ?? "Add to cart"}>
      {!detail ? (
        <p className="py-8 text-center text-sm text-muted" role="status">
          {loadError || "Loading…"}
        </p>
      ) : (
        <div className="grid gap-5">
          <div className="flex gap-4">
            <span className="relative size-24 shrink-0 overflow-hidden rounded-md bg-surface">
              {photo && <Image alt={photo.altText || detail.name} className="object-contain p-1.5" fill sizes="96px" src={photo.url} unoptimized />}
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg font-semibold text-brand-copper">{formatNaira(price / 100)}</span>
                {regular > price && <span className="text-sm text-muted line-through">{formatNaira(regular / 100)}</span>}
              </p>
              <p className="mt-1 text-sm">
                {!variant ? (
                  <span className="text-danger">Choose another option.</span>
                ) : stock <= 0 ? (
                  <span className="text-danger">Sold out</span>
                ) : stock <= 5 ? (
                  <span className="font-medium text-brand-copper">Only {stock} left</span>
                ) : (
                  <span className="text-success">In stock</span>
                )}
              </p>
              <Link className="mt-1 inline-block text-sm text-muted underline-offset-4 hover:underline" href={`/products/${detail.slug}`} prefetch={false}>
                See full details
              </Link>
            </div>
          </div>

          {detail.optionGroups.map((group) => {
            const showPrices = pricesDiffer(detail.variants, group.name);
            return (
              <fieldset key={group.id}>
                <legend className="mb-2 text-sm font-medium text-foreground">
                  {group.name}: <span className="font-normal text-muted">{selection[group.name]}</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {group.values.map((value) => {
                    const state = valueState(detail.variants, selection, group.name, value, leadGroup);
                    const selected = selection[group.name] === value;
                    return (
                      <button
                        aria-disabled={!state.available}
                        aria-pressed={selected}
                        className={`inline-flex min-h-9 flex-col items-center justify-center rounded-full border px-3.5 text-sm ${
                          !state.available
                            ? "cursor-not-allowed border-dashed border-border bg-surface text-muted/60 line-through"
                            : selected
                              ? "border-2 border-foreground font-semibold text-foreground"
                              : "border-border text-foreground hover:border-brand-copper"
                        }`}
                        key={value}
                        onClick={() => state.available && pick(group.name, value)}
                        type="button"
                      >
                        {value}
                        {showPrices && state.available && state.priceKobo !== null && (
                          <span className="text-[0.6875rem] font-normal text-muted">{formatNaira(state.priceKobo / 100)}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          <div className="flex flex-wrap items-center gap-3">
            <div aria-label="Quantity" className="inline-flex h-11 items-center overflow-hidden rounded-md border border-border">
              <button
                aria-label="Decrease quantity"
                className="inline-flex size-11 items-center justify-center hover:bg-surface disabled:text-muted/50"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                type="button"
              >
                −
              </button>
              <span aria-live="polite" className="min-w-9 text-center text-sm">
                {quantity}
              </span>
              <button
                aria-label="Increase quantity"
                className="inline-flex size-11 items-center justify-center hover:bg-surface disabled:text-muted/50"
                disabled={quantity >= stock}
                onClick={() => setQuantity((q) => q + 1)}
                type="button"
              >
                +
              </button>
            </div>
            <Button className="flex-1" disabled={!variant || stock <= 0 || adding} onClick={() => void add()} variant="secondary">
              {adding ? "Adding…" : !variant ? "Choose an option" : stock <= 0 ? "Sold out" : "Add to cart"}
            </Button>
          </div>
          {notice && (
            <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-brand-copper" role="status">
              {notice}
              {notice === "Added to your cart." && (
                <Link className="font-semibold underline-offset-4 hover:underline" href="/cart" prefetch={false}>
                  View cart
                </Link>
              )}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
