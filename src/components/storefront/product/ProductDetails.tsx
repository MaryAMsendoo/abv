"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { useStorefrontState } from "@/context/StorefrontState";
import { usePublicSettings } from "@/lib/public-settings";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatNaira } from "@/lib/currency";
import { ProductReviews } from "@/components/storefront/product/ProductReviews";
import type { PublicProductDetail } from "@/services/storefrontApi";
import type { Product } from "@/types/product";

// Accept either a rich backend detail or a legacy flat Product
type ProductDetailsProps =
  | { detail: PublicProductDetail; product?: never }
  | { product: Product; detail?: never };

function resolveSelectedVariant(
  detail: PublicProductDetail,
  selectedOptions: Record<string, string>,
) {
  return detail.variants.find((v) =>
    Object.entries(selectedOptions).every(
      ([groupName, val]) => v.options[groupName] === val,
    ),
  );
}

export function ProductDetails({ product, detail }: ProductDetailsProps) {
  const router = useRouter();
  const { addToCart, toggleWishlist, wishlistIds } = useStorefrontState();
  const wishlistEnabled = usePublicSettings().wishlist_enabled;

  // Resolved display values
  const name = detail?.name ?? product!.name;
  const slug = detail?.slug ?? product!.slug;
  const description = detail?.description ?? product!.description;
  const categoryName = detail?.category.name;
  const categorySlug = detail?.category.slug;
  const productId = detail?.id ?? product!.id;
  const isNew = product?.isNew ?? false;
  const optionGroups = detail?.optionGroups ?? [];
  const legacyVariants = product?.variants ?? [];
  const allImages = detail?.images ?? [];
  // The option staff linked photos to (usually Colour). Its choices show as
  // photos, and picking one shows that choice's photos first.
  const photoGroup = allImages.find((image) => image.option)?.option?.group;
  const photoFor = (value: string) =>
    allImages.find((image) => image.option?.group === photoGroup && image.option?.value === value);
  const basePriceNaira = detail
    ? Math.round(Number(detail.priceKobo) / 100)
    : product!.price;
  const compareAtNaira = product?.compareAtPrice;

  // State
  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [activeGalleryIndex, setActiveGalleryIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(
    () => {
      if (detail) {
        return Object.fromEntries(
          detail.optionGroups.map((g) => [g.name, g.values[0] ?? ""]),
        );
      }
      return Object.fromEntries(
        (product?.variants ?? []).map((v) => [v.name, v.options[0] ?? ""]),
      );
    },
  );
  const [notice, setNotice] = useState("");

  // Photos for the chosen option first, then photos for every option; other
  // choices' photos are hidden. Without linked photos this is every photo.
  const chosenValue = photoGroup ? selectedOptions[photoGroup] : undefined;
  const gallery = photoGroup
    ? [
        ...allImages.filter((image) => image.option?.group === photoGroup && image.option.value === chosenValue),
        ...allImages.filter((image) => !image.option || image.option.group !== photoGroup),
      ]
    : allImages;

  // Primary image
  const primaryImg = photoGroup ? gallery[0] : (gallery.find((i) => i.isPrimary) ?? gallery[0]);
  const mainImageUrl = primaryImg?.url ?? product?.image ?? "/assets/abv-logo.png";
  const mainImageAlt = primaryImg?.altText ?? product?.imageAlt ?? name;

  const isWishlisted = wishlistIds.includes(productId);

  // Resolve variant stock + price override from backend data
  const selectedVariant = detail
    ? resolveSelectedVariant(detail, selectedOptions)
    : null;
  const displayPriceNaira = selectedVariant
    ? Math.round(Number(selectedVariant.priceKobo) / 100)
    : basePriceNaira;
  const availableStock = selectedVariant
    ? Number(selectedVariant.availableQuantity)
    : 9999;
  const outOfStock = availableStock === 0;

  // Discount badge
  const discount =
    compareAtNaira && compareAtNaira > displayPriceNaira
      ? Math.round(((compareAtNaira - displayPriceNaira) / compareAtNaira) * 100)
      : undefined;

  // Active gallery image
  const activeImage = gallery[activeGalleryIndex] ?? { url: mainImageUrl, altText: mainImageAlt };

  function updateOption(groupName: string, value: string) {
    setSelectedOptions((prev) => ({ ...prev, [groupName]: value }));
    // A new colour starts on its own first photo.
    if (groupName === photoGroup) setActiveGalleryIndex(0);
    setNotice("");
  }

  async function handleAddToCart() {
    if (outOfStock) {
      setNotice("This variant is out of stock.");
      return;
    }
    setIsAddingToCart(true);
    try {
      await addToCart(productId, quantity, selectedOptions, selectedVariant?.id, {
        name,
        slug,
        image: gallery[0]?.url ?? mainImageUrl,
        imageAlt: gallery[0]?.altText ?? mainImageAlt,
        priceKobo: Number(
          selectedVariant?.priceKobo ?? detail?.priceKobo ?? displayPriceNaira * 100,
        ),
        availableQuantity: availableStock,
      });
      setNotice(`${quantity} × ${name} added to your cart.`);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "This item could not be added to your cart. Please try again.",
      );
    } finally {
      setIsAddingToCart(false);
    }
  }

  async function handleBuyNow() {
    if (outOfStock) {
      setNotice("This variant is out of stock.");
      return;
    }
    setIsAddingToCart(true);
    try {
      await addToCart(productId, quantity, selectedOptions, selectedVariant?.id, {
        name,
        slug,
        image: mainImageUrl,
        imageAlt: mainImageAlt,
        priceKobo: Number(
          selectedVariant?.priceKobo ?? detail?.priceKobo ?? displayPriceNaira * 100,
        ),
        availableQuantity: availableStock,
      });
      router.push("/checkout");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "This item could not be added to your cart. Please try again.",
      );
    } finally {
      setIsAddingToCart(false);
    }
  }

  return (
    <main className="flex-1" id="main-content">
      <div className="mx-auto w-full max-w-[var(--content-width)] px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8">
        {/* Breadcrumb */}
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
                href={categorySlug ? `/categories/${categorySlug}` : "/shop"}
                prefetch={false}
              >
                {categoryName ?? "Shop"}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">
              {name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)] lg:gap-12">
          {/* Image gallery */}
          <div>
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
                alt={activeImage.altText}
                className="object-contain p-8 sm:p-12"
                fill
                priority
                sizes="(max-width: 1023px) 100vw, 60vw"
                src={activeImage.url}
                unoptimized
              />
              {gallery.length > 1 && (
                <>
                  <button
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-lg text-foreground shadow-sm hover:bg-white"
                    onClick={() =>
                      setActiveGalleryIndex((index) => (index - 1 + gallery.length) % gallery.length)
                    }
                    type="button"
                  >
                    ‹
                  </button>
                  <button
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-lg text-foreground shadow-sm hover:bg-white"
                    onClick={() => setActiveGalleryIndex((index) => (index + 1) % gallery.length)}
                    type="button"
                  >
                    ›
                  </button>
                  <span
                    aria-live="polite"
                    className="absolute bottom-3 right-3 z-10 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white tabular-nums"
                  >
                    {activeGalleryIndex + 1} / {gallery.length}
                  </span>
                </>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {gallery.map((img, idx) => (
                  <button
                    aria-label={img.altText || `Image ${idx + 1}`}
                    className={`relative size-16 shrink-0 overflow-hidden rounded-md border-2 transition-colors ${
                      activeGalleryIndex === idx
                        ? "border-brand-copper"
                        : "border-border hover:border-brand-copper/50"
                    }`}
                    key={img.id}
                    onClick={() => setActiveGalleryIndex(idx)}
                    type="button"
                  >
                    <Image
                      alt={img.altText}
                      className="object-contain p-1"
                      fill
                      sizes="64px"
                      src={img.url}
                      unoptimized
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product info */}
          <section aria-labelledby="product-title" className="lg:pt-2">
            {isNew && (
              <Badge className="mb-3 bg-surface text-foreground">New arrival</Badge>
            )}
            <h1
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
              id="product-title"
            >
              {name}
            </h1>
            <a className="mt-2 inline-flex items-center gap-2 text-sm text-muted hover:text-brand-copper" href="#reviews">
              {((detail?.rating ?? product!.rating) > 0) && (
                <span aria-label={`${detail?.rating ?? product!.rating} out of 5 stars`} className="text-amber-700">
                  ★ {Number(detail?.rating ?? product!.rating).toFixed(1)}
                </span>
              )}
              {detail?.reviewCount ?? product!.reviewCount}{" "}
              {(detail?.reviewCount ?? product!.reviewCount) === 1 ? "review" : "reviews"}
            </a>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-lg font-semibold text-brand-copper">
                {formatNaira(displayPriceNaira)}
              </span>
              {compareAtNaira && compareAtNaira > displayPriceNaira && (
                <span className="text-sm text-muted line-through">
                  {formatNaira(compareAtNaira)}
                </span>
              )}
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">{description}</p>

            {/* Option groups from backend */}
            {optionGroups.map((group) => (
              <fieldset className="mt-6" key={group.id ?? group.name}>
                <legend className="mb-3 text-sm font-medium text-foreground">
                  {group.name}:{" "}
                  <span className="font-normal text-muted">
                    {selectedOptions[group.name]}
                  </span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {(group.values ?? []).map((value) => {
                    const selected = selectedOptions[group.name] === value;
                    // Check stock for this option if variants are available
                    const matchingVariant = detail?.variants.find(
                      (v) =>
                        v.options[group.name] === value &&
                        Object.entries(selectedOptions)
                          .filter(([k]) => k !== group.name)
                          .every(([k, val]) => v.options[k] === val),
                    );
                    const optionOutOfStock =
                      detail && matchingVariant
                        ? Number(matchingVariant.availableQuantity) === 0
                        : false;
                    const swatch = group.name === photoGroup ? photoFor(value) : undefined;

                    if (swatch) {
                      // Choose a colour by its photo, like most fashion shops.
                      return (
                        <button
                          aria-disabled={optionOutOfStock}
                          aria-label={`${group.name}: ${value}${optionOutOfStock ? " (sold out)" : ""}`}
                          aria-pressed={selected}
                          className={`grid w-16 gap-1 text-center text-xs ${optionOutOfStock ? "cursor-not-allowed opacity-50" : ""}`}
                          key={value}
                          onClick={() => {
                            if (!optionOutOfStock) updateOption(group.name, value);
                          }}
                          title={value}
                          type="button"
                        >
                          <span
                            className={`relative block size-16 overflow-hidden rounded-md border-2 bg-surface ${
                              selected ? "border-brand-copper" : "border-border hover:border-brand-copper/60"
                            }`}
                          >
                            <Image alt="" className="object-cover" fill sizes="64px" src={swatch.url} unoptimized />
                          </span>
                          <span className={`truncate ${selected ? "font-semibold text-foreground" : "text-muted"} ${optionOutOfStock ? "line-through" : ""}`}>
                            {value}
                          </span>
                        </button>
                      );
                    }

                    return (
                      <button
                        aria-disabled={optionOutOfStock}
                        aria-pressed={selected}
                        className={`min-h-10 min-w-10 rounded-md border px-3 text-sm transition-colors ${
                          optionOutOfStock
                            ? "cursor-not-allowed border-border bg-surface text-muted/50 line-through"
                            : selected
                              ? "border-brand-copper bg-brand-copper text-white"
                              : "border-border bg-white text-foreground hover:border-brand-copper"
                        }`}
                        key={value}
                        onClick={() => {
                          if (!optionOutOfStock) updateOption(group.name, value);
                        }}
                        type="button"
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            {/* Legacy variant groups (static products only) */}
            {optionGroups.length === 0 &&
              legacyVariants.map((variant) => (
                <fieldset className="mt-6" key={variant.name}>
                  <legend className="mb-3 text-sm font-medium text-foreground">
                    {variant.name}:{" "}
                    <span className="font-normal text-muted">
                      {selectedOptions[variant.name]}
                    </span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {variant.options.map((option) => {
                      const selected = selectedOptions[variant.name] === option;
                      return (
                        <button
                          aria-pressed={selected}
                          className={`min-h-10 min-w-10 rounded-md border px-3 text-sm transition-colors ${
                            selected
                              ? "border-brand-copper bg-brand-copper text-white"
                              : "border-border bg-white text-foreground hover:border-brand-copper"
                          }`}
                          key={option}
                          onClick={() => updateOption(variant.name, option)}
                          type="button"
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}

            {/* Stock indicator */}
            {detail && (
              <p
                className={`mt-4 text-sm font-medium ${
                  outOfStock ? "text-danger" : availableStock <= 5 ? "text-amber-600" : "text-success"
                }`}
              >
                {outOfStock
                  ? "Out of stock"
                  : availableStock <= 5
                    ? `Only ${availableStock} left in stock`
                    : "In stock"}
              </p>
            )}

            {/* Quantity + Add to cart */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <div
                aria-label="Quantity"
                className="inline-flex h-11 items-center overflow-hidden rounded-md border border-border"
              >
                <button
                  aria-label="Decrease quantity"
                  className="inline-flex size-11 items-center justify-center hover:bg-surface disabled:cursor-not-allowed disabled:text-muted/50"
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
                  className="inline-flex size-11 items-center justify-center hover:bg-surface disabled:cursor-not-allowed disabled:text-muted/50"
                  disabled={detail ? quantity >= availableStock : false}
                  onClick={() => setQuantity((q) => q + 1)}
                  type="button"
                >
                  +
                </button>
              </div>
              <Button
                className="min-w-36 flex-1 sm:flex-none"
                disabled={outOfStock || isAddingToCart}
                onClick={handleAddToCart}
                variant="secondary"
              >
                {outOfStock ? "Out of stock" : isAddingToCart ? "Adding…" : "Add to cart"}
              </Button>
              {wishlistEnabled && (
              <Button
                aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                aria-pressed={isWishlisted}
                className="size-11 min-h-11 px-0"
                onClick={() => {
                  toggleWishlist(productId);
                  setNotice(
                    isWishlisted
                      ? "Removed from your wishlist."
                      : "Added to your wishlist.",
                  );
                }}
                variant="outline"
              >
                <Icon
                  className={`size-5 ${isWishlisted ? "fill-brand-copper text-brand-copper" : ""}`}
                  name="heart"
                />
              </Button>
              )}
            </div>
            <Button
              className="mt-3 w-full sm:w-auto"
              disabled={outOfStock || isAddingToCart}
              onClick={handleBuyNow}
            >
              {isAddingToCart ? "Adding…" : "Buy now"}
            </Button>
            <p aria-live="polite" className="mt-3 min-h-6 text-sm text-brand-copper">
              {notice}
            </p>
          </section>
        </div>

        <div className="mt-14 border-t border-border pt-10">
          <ProductReviews
            productId={productId}
            rating={detail?.rating ?? product!.rating}
            reviewCount={detail?.reviewCount ?? product!.reviewCount}
          />
        </div>
      </div>
    </main>
  );
}
