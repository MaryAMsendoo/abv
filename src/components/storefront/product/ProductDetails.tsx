"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { useStorefrontState } from "@/context/StorefrontState";
import { usePublicSettings, whatsappHref } from "@/lib/public-settings";
import { WhatsAppMark } from "@/components/storefront/layout/WhatsAppButton";
import { Modal } from "@/components/admin/ui/Modal";
import { BackInStockAlert } from "@/components/storefront/product/BackInStockAlert";
import { TypeYourSize } from "@/components/storefront/product/TypeYourSize";

// The shop's public address, for links shared outside the site.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://attractionsbyvera.com";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatNaira } from "@/lib/currency";
import { choose, initialSelection, pricesDiffer, valueState } from "@/lib/variant-picker";
import { saleTimeLeft, soldLabel } from "@/lib/sales";
import { ProductReviews } from "@/components/storefront/product/ProductReviews";
import { RecentlyViewed, rememberViewed } from "@/components/storefront/home/RecentlyViewed";
import type { PublicProductDetail } from "@/services/storefrontApi";
import type { Product } from "@/types/product";

import { useNoticeToast, useToast } from "@/components/ui/Toast";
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

/** A small tick in a circle, marking the chosen swatch. */
function ChosenTick() {
  return (
    <span
      aria-hidden="true"
      className="absolute bottom-1 right-1 grid size-5 place-items-center rounded-full bg-foreground text-white ring-2 ring-white"
    >
      <Icon className="size-3" name="check" />
    </span>
  );
}

export function ProductDetails({ product, detail }: ProductDetailsProps) {
  const router = useRouter();
  const { addToCart, toggleWishlist, wishlistIds } = useStorefrontState();
  const settings = usePublicSettings();
  const wishlistEnabled = settings.wishlist_enabled;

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

  // State
  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [activeGalleryIndex, setActiveGalleryIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(
    () => {
      // Start on a combination that's in stock.
      if (detail) return initialSelection(detail.optionGroups, detail.variants);
      return Object.fromEntries(
        (product?.variants ?? []).map((v) => [v.name, v.options[0] ?? ""]),
      );
    },
  );
  const [notice, setNotice] = useNoticeToast();
  const toast = useToast();
  const sizeGuide = detail?.category.sizeGuide?.trim() ?? "";
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  // Phones: while the Add to cart row is off screen, a bar keeps it in reach.
  const buyRow = useRef<HTMLDivElement>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);
  useEffect(() => {
    rememberViewed(productId);
  }, [productId]);
  useEffect(() => {
    const row = buyRow.current;
    if (!row) return;
    const observer = new IntersectionObserver(([entry]) => {
      // Whenever the main Add to cart isn't on screen: above it or below it.
      setShowStickyBar(!entry.isIntersecting);
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  // Every photo, in the order staff set. Photos linked to a choice (usually a
  // colour) are choices themselves: showing one selects it.
  const gallery = allImages;
  const chosenValue = photoGroup ? selectedOptions[photoGroup] : undefined;
  const firstPhotoOf = (value: string | undefined) =>
    value === undefined
      ? -1
      : gallery.findIndex((image) => image.option?.group === photoGroup && image.option?.value === value);

  // Start on the photo of the choice selected when the page opens.
  useEffect(() => {
    const index = firstPhotoOf(chosenValue);
    if (index > 0) setActiveGalleryIndex(index);
    // Only on first load: afterwards the shopper drives the gallery.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Primary image
  const primaryImg = gallery.find((i) => i.isPrimary) ?? gallery[0];
  // The chosen colour's photo goes into the cart with it.
  const chosenPhoto = photoGroup ? gallery[firstPhotoOf(chosenValue)] : undefined;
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
  // With real variants, a combination that doesn't exist can't be bought.
  const availableStock = selectedVariant
    ? Number(selectedVariant.availableQuantity)
    : detail
      ? 0
      : 9999;
  const outOfStock = availableStock === 0;
  const missingCombination = Boolean(detail) && !selectedVariant;
  // The option with photos (usually Colour) leads; the rest follow it.
  const leadGroup = photoGroup ?? optionGroups[0]?.name ?? "";

  // A running discount: the regular price of the chosen option, crossed out.
  const compareAtNaira = detail?.discount
    ? Math.round(Number(selectedVariant?.regularPriceKobo ?? detail.regularPriceKobo) / 100)
    : product?.compareAtPrice;
  const timeLeft = saleTimeLeft(detail?.discount?.endsAt);
  const sold = soldLabel(detail?.soldCount);

  // Discount badge
  const discount =
    compareAtNaira && compareAtNaira > displayPriceNaira
      ? Math.round(((compareAtNaira - displayPriceNaira) / compareAtNaira) * 100)
      : undefined;

  // Active gallery image
  const activeImage = gallery[activeGalleryIndex] ?? { url: mainImageUrl, altText: mainImageAlt };

  function updateOption(groupName: string, value: string) {
    const next = detail
      ? choose(detail.variants, selectedOptions, groupName, value, leadGroup)
      : { ...selectedOptions, [groupName]: value };
    setSelectedOptions(next);
    // Keep the quantity within what the new choice has in stock.
    const nextVariant = detail ? resolveSelectedVariant(detail, next) : null;
    if (nextVariant) {
      setQuantity((q) => Math.max(1, Math.min(q, Number(nextVariant.availableQuantity))));
    }
    // A new colour shows its own photo (unless one of its photos is showing).
    if (groupName === photoGroup && gallery[activeGalleryIndex]?.option?.value !== value) {
      const index = firstPhotoOf(value);
      if (index >= 0) setActiveGalleryIndex(index);
    }
    setNotice("");
  }

  /** Shows a photo; a photo of another colour selects that colour (and its price). */
  function showPhoto(index: number) {
    setActiveGalleryIndex(index);
    const option = gallery[index]?.option;
    if (photoGroup && detail && option?.group === photoGroup && option.value !== selectedOptions[photoGroup]) {
      const state = valueState(detail.variants, selectedOptions, photoGroup, option.value, leadGroup);
      if (state.exists) {
        const next = choose(detail.variants, selectedOptions, photoGroup, option.value, leadGroup);
        setSelectedOptions(next);
        const nextVariant = resolveSelectedVariant(detail, next);
        if (nextVariant) setQuantity((q) => Math.max(1, Math.min(q, Number(nextVariant.availableQuantity))));
        setNotice("");
      }
    }
  }

  // Price under each linked thumbnail, when the choices cost different amounts.
  const photoPrices = photoGroup && detail && pricesDiffer(detail.variants, photoGroup);
  const photoPrice = (value: string) => {
    if (!detail || !photoGroup) return null;
    const kobo = valueState(detail.variants, selectedOptions, photoGroup, value, leadGroup).priceKobo;
    return kobo === null ? null : formatNaira(Math.round(kobo / 100));
  };

  async function handleAddToCart() {
    if (outOfStock) {
      setNotice(missingCombination ? "This combination isn't available. Choose another option." : "This option is sold out.");
      return;
    }
    setIsAddingToCart(true);
    try {
      await addToCart(productId, quantity, selectedOptions, selectedVariant?.id, {
        name,
        slug,
        image: chosenPhoto?.url ?? mainImageUrl,
        imageAlt: chosenPhoto?.altText ?? mainImageAlt,
        priceKobo: Number(
          selectedVariant?.priceKobo ?? detail?.priceKobo ?? displayPriceNaira * 100,
        ),
        availableQuantity: availableStock,
      });
      toast(`${quantity} × ${name} added to your cart.`, {
        tone: "success",
        action: { label: "View cart", href: "/cart" },
      });
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "This didn't go into your cart. Please try again.",
      );
    } finally {
      setIsAddingToCart(false);
    }
  }

  async function handleBuyNow() {
    if (outOfStock) {
      setNotice(missingCombination ? "This combination isn't available. Choose another option." : "This option is sold out.");
      return;
    }
    setIsAddingToCart(true);
    try {
      await addToCart(productId, quantity, selectedOptions, selectedVariant?.id, {
        name,
        slug,
        image: chosenPhoto?.url ?? mainImageUrl,
        imageAlt: chosenPhoto?.altText ?? mainImageAlt,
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
          : "This didn't go into your cart. Please try again.",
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
                    onClick={() => showPhoto((activeGalleryIndex - 1 + gallery.length) % gallery.length)}
                    type="button"
                  >
                    ‹
                  </button>
                  <button
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-lg text-foreground shadow-sm hover:bg-white"
                    onClick={() => showPhoto((activeGalleryIndex + 1) % gallery.length)}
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
                {gallery.map((img, idx) => {
                  const price = photoPrices && img.option?.group === photoGroup ? photoPrice(img.option.value) : null;
                  return (
                    <button
                      aria-label={`${img.option?.group === photoGroup && img.option ? `${img.option.value}${price ? `, ${price}` : ""}` : img.altText || `Image ${idx + 1}`}`}
                      aria-pressed={activeGalleryIndex === idx}
                      className="grid w-16 shrink-0 gap-1 text-center"
                      key={img.id}
                      onClick={() => showPhoto(idx)}
                      type="button"
                    >
                      <span
                        className={`relative block size-16 overflow-hidden rounded-md border-2 transition-colors ${
                          activeGalleryIndex === idx ? "border-brand-copper" : "border-border hover:border-brand-copper/50"
                        }`}
                      >
                        <Image alt="" className="object-contain p-1" fill sizes="64px" src={img.url} unoptimized />
                      </span>
                      {price && (
                        <span
                          className={`truncate text-[0.6875rem] tabular-nums ${
                            activeGalleryIndex === idx ? "font-semibold text-brand-copper" : "text-muted"
                          }`}
                        >
                          {price}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Product info */}
          <section aria-labelledby="product-title" className="lg:pt-2">
            {isNew && (
              <Badge className="mb-3 bg-surface text-foreground">New arrival</Badge>
            )}
            <h1
              className="text-lg font-semibold leading-snug tracking-tight text-foreground sm:text-xl"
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
              {sold && (
                <span className="text-muted">
                  <span aria-hidden="true">· </span>
                  {sold}
                </span>
              )}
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
              {discount && timeLeft && (
                <span className="rounded-sm bg-brand-copper px-2 py-0.5 text-xs font-semibold text-white">
                  {discount}% off · {timeLeft}
                </span>
              )}
            </div>
            <p className="mt-3 text-[0.8125rem] leading-5 text-muted">{description}</p>

            {/* Option groups from backend */}
            {optionGroups.map((group) => {
              const showPrices = detail ? pricesDiffer(detail.variants, group.name) : false;
              return (
              <fieldset className="mt-6" key={group.id ?? group.name}>
                <legend className="mb-3 flex w-full flex-wrap items-center justify-between gap-2 text-sm font-medium text-foreground">
                  <span>
                    {group.name}:{" "}
                    <span className="font-normal text-muted">
                      {selectedOptions[group.name]}
                    </span>
                  </span>
                  {sizeGuide && /size/i.test(group.name) && (
                    <button
                      className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground hover:border-brand-copper hover:text-brand-copper"
                      onClick={() => setSizeGuideOpen(true)}
                      type="button"
                    >
                      Size guide
                    </button>
                  )}
                </legend>
                {group.notes?.[selectedOptions[group.name] ?? ""] && (
                  <p className="-mt-1 mb-3 text-sm text-muted">{group.notes[selectedOptions[group.name]!]}</p>
                )}
                <div className="flex flex-wrap gap-2.5">
                  {(group.values ?? []).map((value) => {
                    const selected = selectedOptions[group.name] === value;
                    const state = detail
                      ? valueState(detail.variants, selectedOptions, group.name, value, leadGroup)
                      : { available: true, exists: true, priceKobo: null };
                    const optionOutOfStock = !state.available;
                    // Sold out but real: can be picked, to ask for a back-in-stock email.
                    const pickable = state.exists;
                    const priceText =
                      showPrices && state.priceKobo !== null ? formatNaira(Math.round(state.priceKobo / 100)) : null;
                    const swatch = group.name === photoGroup ? photoFor(value) : undefined;

                    if (swatch) {
                      // Choose a colour by its photo, like most fashion shops.
                      return (
                        <button
                          aria-disabled={!pickable}
                          aria-label={`${group.name}: ${value}${priceText ? `, ${priceText}` : ""}${optionOutOfStock ? " (sold out)" : ""}`}
                          aria-pressed={selected}
                          className={`grid min-w-[4.5rem] justify-items-center gap-1 text-center text-xs ${pickable ? "" : "cursor-not-allowed"}`}
                          key={value}
                          onClick={() => {
                            if (pickable) updateOption(group.name, value);
                          }}
                          title={value}
                          type="button"
                        >
                          <span
                            className={`relative block size-[4.5rem] overflow-hidden rounded-md border-2 bg-surface ${
                              selected ? "border-foreground" : "border-border hover:border-brand-copper/60"
                            }`}
                          >
                            <Image
                              alt=""
                              className={`object-cover ${optionOutOfStock ? "opacity-40 grayscale" : ""}`}
                              fill
                              sizes="72px"
                              src={swatch.url}
                              unoptimized
                            />
                            {optionOutOfStock && (
                              <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-[0.625rem] font-medium text-white">
                                Sold out
                              </span>
                            )}
                            {selected && <ChosenTick />}
                          </span>
                          <span className={`truncate ${selected ? "font-semibold text-foreground" : "text-muted"}`}>
                            {value}
                          </span>
                          {priceText && (
                            <span className={`-mt-1 whitespace-nowrap tabular-nums ${selected ? "font-semibold text-brand-copper" : "text-muted"}`}>
                              {priceText}
                            </span>
                          )}
                        </button>
                      );
                    }

                    return (
                      <button
                        aria-disabled={!pickable}
                        aria-label={`${group.name}: ${value}${priceText ? `, ${priceText}` : ""}${!pickable ? " (not available)" : optionOutOfStock ? " (sold out)" : ""}`}
                        aria-pressed={selected}
                        className={`inline-flex min-h-10 min-w-12 flex-col items-center justify-center rounded-full border px-4 text-sm transition-colors ${
                          !pickable
                            ? "cursor-not-allowed border-dashed border-border bg-surface text-muted/60 line-through"
                            : optionOutOfStock
                              ? `border-dashed bg-surface text-muted line-through ${selected ? "border-2 border-foreground" : "border-border hover:border-brand-copper"}`
                              : selected
                                ? "border-2 border-foreground bg-white font-semibold text-foreground"
                                : "border-border bg-white text-foreground hover:border-brand-copper"
                        }`}
                        key={value}
                        onClick={() => {
                          if (pickable) updateOption(group.name, value);
                        }}
                        title={!pickable ? `${value} isn't available with your other choices` : optionOutOfStock ? `${value} is sold out` : undefined}
                        type="button"
                      >
                        <span>{value}</span>
                        {priceText && !optionOutOfStock && (
                          <span className="text-[0.6875rem] font-normal text-muted tabular-nums">{priceText}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {/size/i.test(group.name) && group.values.length > 3 && (
                  <TypeYourSize
                    groupName={group.name}
                    onPick={(value) => updateOption(group.name, value)}
                    values={group.values}
                  />
                )}
              </fieldset>
              );
            })}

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
              <p className="mt-5 text-sm font-medium">
                {missingCombination ? (
                  <span className="text-danger">This combination isn&apos;t available. Choose another option.</span>
                ) : outOfStock ? (
                  <span className="text-danger">
                    {optionGroups.length > 1
                      ? `${optionGroups
                          .filter((group) => group.name !== leadGroup)
                          .map((group) => `${group.name} ${selectedOptions[group.name]}`)
                          .join(", ")} isn't available in ${selectedOptions[leadGroup]} right now.`
                      : optionGroups.length === 1
                        ? `${selectedOptions[leadGroup]} isn't available right now.`
                        : "Sold out"}
                  </span>
                ) : availableStock <= 5 ? (
                  <span className="inline-flex rounded-sm bg-brand-copper px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                    Only {availableStock} left
                  </span>
                ) : (
                  <span className="text-success">In stock</span>
                )}
              </p>
            )}

            {selectedVariant && outOfStock && <BackInStockAlert slug={slug} variantId={selectedVariant.id} />}

            {/* Quantity + Add to cart */}
            <div className="mt-7 flex flex-wrap items-center gap-3" ref={buyRow}>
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
                {missingCombination ? "Choose an option" : outOfStock ? "Sold out" : isAddingToCart ? "Adding…" : "Add to cart"}
              </Button>
              {wishlistEnabled && (
              <button
                aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                aria-pressed={isWishlisted}
                className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full border transition-colors ${
                  isWishlisted
                    ? "border-brand-copper bg-brand-copper/10 text-brand-copper"
                    : "border-foreground text-foreground hover:bg-surface"
                }`}
                type="button"
                onClick={() => {
                  toggleWishlist(productId);
                  setNotice(
                    isWishlisted
                      ? "Removed from your wishlist."
                      : "Added to your wishlist.",
                  );
                }}
              >
                <Icon
                  className={`size-5 ${isWishlisted ? "fill-brand-copper text-brand-copper" : ""}`}
                  name="heart"
                />
              </button>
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
            {settings.whatsapp_number && (
              <a
                className="mt-1 inline-flex min-h-10 items-center gap-2 rounded-full border border-[#25D366]/40 bg-[#25D366]/10 px-4 text-sm font-semibold text-[#0b7a3e] hover:bg-[#25D366]/20"
                href={whatsappHref(
                  settings.whatsapp_number,
                  `Hello, I'd like to ask about ${name}${
                    Object.keys(selectedOptions).length
                      ? ` (${Object.entries(selectedOptions).map(([group, value]) => `${group}: ${value}`).join(", ")})`
                      : ""
                  }: ${SITE_URL}/products/${slug}`,
                )}
                rel="noopener noreferrer"
                target="_blank"
              >
                <WhatsAppMark className="size-5 text-[#25D366]" />
                Ask about this item on WhatsApp
              </a>
            )}
          </section>
        </div>

        <div className="mt-14 border-t border-border pt-10">
          <ProductReviews
            productId={productId}
            rating={detail?.rating ?? product!.rating}
            reviewCount={detail?.reviewCount ?? product!.reviewCount}
          />
        </div>
        <RecentlyViewed excludeId={productId} />
      </div>
      {sizeGuide && (
        <Modal
          description={`For ${detail?.category.name ?? "this category"}`}
          onClose={() => setSizeGuideOpen(false)}
          open={sizeGuideOpen}
          size="md"
          title="Size guide"
        >
          <p className="whitespace-pre-line text-sm leading-7 text-foreground">{sizeGuide}</p>
        </Modal>
      )}
      <div
        aria-hidden={!showStickyBar}
        className={`fixed inset-x-0 z-30 border-t border-border bg-white/95 px-4 py-2.5 backdrop-blur transition-transform duration-300 md:hidden bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] ${
          showStickyBar ? "translate-y-0" : "pointer-events-none translate-y-[200%]"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted">{name}</p>
            <p className="flex items-baseline gap-1.5">
              <span className="text-base font-semibold text-brand-copper">{formatNaira(displayPriceNaira)}</span>
              {compareAtNaira && compareAtNaira > displayPriceNaira && (
                <span className="text-xs text-muted line-through">{formatNaira(compareAtNaira)}</span>
              )}
            </p>
          </div>
          <Button
            className="min-h-11 shrink-0 px-5"
            disabled={outOfStock || isAddingToCart}
            onClick={handleAddToCart}
            tabIndex={showStickyBar ? undefined : -1}
            variant="secondary"
          >
            {missingCombination ? "Choose an option" : outOfStock ? "Sold out" : isAddingToCart ? "Adding…" : "Add to cart"}
          </Button>
        </div>
      </div>
    </main>
  );
}
