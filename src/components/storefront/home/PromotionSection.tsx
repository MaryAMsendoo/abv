"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicPromotion } from "@/services/promotionsApi";

const SLIDE_SECONDS = 3;

/**
 * Promotion tiles from Admin → Promotions as a slideshow: one per screen on
 * phones, two side by side on larger screens. Slides move on by themselves
 * every few seconds (pausing while someone touches or hovers), can be
 * swiped, and the photos slowly zoom. No dots: there may be many tiles.
 * No movement with reduced motion.
 */
export function PromotionSection({ tiles }: { tiles: PublicPromotion[] }) {
  const scroller = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const slideWidth = useCallback(() => {
    const first = scroller.current?.querySelector<HTMLElement>("li");
    return first ? first.offsetWidth + 12 : 1;
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const element = scroller.current;
      if (!element) return;
      element.scrollTo({ left: index * slideWidth(), behavior: reducedMotion ? "auto" : "smooth" });
    },
    [reducedMotion, slideWidth],
  );

  // Move on by itself, back to the first slide after the last one fits.
  useEffect(() => {
    if (tiles.length < 2 || paused || reducedMotion) return;
    const timer = setInterval(() => {
      const element = scroller.current;
      if (!element) return;
      const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 8;
      goTo(atEnd ? 0 : active + 1);
    }, SLIDE_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [active, goTo, paused, reducedMotion, tiles.length]);

  if (tiles.length === 0) return null;

  function onScroll() {
    const element = scroller.current;
    if (!element) return;
    setActive(Math.round(element.scrollLeft / slideWidth()));
  }

  return (
    <>
    <PromotionGrid reducedMotion={reducedMotion} tiles={tiles} />
    <section
      aria-label="Promotions"
      aria-roledescription="carousel"
      className="py-4 lg:hidden"
      onBlur={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchEnd={() => setTimeout(() => setPaused(false), 4000)}
      onTouchStart={() => setPaused(true)}
    >
      <ul
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={onScroll}
        ref={scroller}
      >
        {tiles.map((promotion, index) => (
          <li
            aria-label={`${index + 1} of ${tiles.length}`}
            aria-roledescription="slide"
            className={`shrink-0 snap-start ${tiles.length > 1 ? "w-full md:w-[calc(50%-0.375rem)]" : "w-full"}`}
            key={promotion.id}
          >
            <PromotionTile promotion={promotion} visible={index === active || index === active + 1} />
          </li>
        ))}
      </ul>
    </section>
    </>
  );
}

// Where each tile sits on the desktop grid (4 columns, 2 rows), by how many there are.
const GRID_PLACES: Record<number, string[]> = {
  1: ["col-span-4 row-span-2"],
  2: ["col-span-2 row-span-2", "col-span-2 row-span-2"],
  3: ["col-span-2 row-span-2", "col-span-2", "col-span-2"],
  4: ["col-span-2 row-span-2", "col-span-2", "col-span-1", "col-span-1"],
};

/**
 * Desktop: four tiles as a grid, one large on the left, one wide top right
 * and two small below it (fewer tiles fill the space evenly). With more than
 * four, the grid moves on to the next four every few seconds, pausing while
 * the mouse is over it.
 */
function PromotionGrid({ tiles, reducedMotion }: { tiles: PublicPromotion[]; reducedMotion: boolean }) {
  const [start, setStart] = useState(0);
  const [paused, setPaused] = useState(false);
  const slots = Math.min(tiles.length, 4);
  const rotates = tiles.length > 4;

  useEffect(() => {
    if (!rotates || paused || reducedMotion) return;
    const timer = setInterval(() => setStart((current) => (current + 4) % tiles.length), SLIDE_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, rotates, tiles.length]);

  const places = GRID_PLACES[slots] ?? GRID_PLACES[4]!;
  const shown = Array.from({ length: slots }, (_, index) => tiles[(start + index) % tiles.length]!);
  return (
    <section
      aria-label="Promotions"
      className="hidden py-6 lg:block"
      onBlur={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <ul aria-live={rotates ? "off" : undefined} className="grid h-[34rem] grid-cols-4 grid-rows-2 gap-4 xl:h-[38rem]">
        {shown.map((promotion, index) => {
          const small = places[index] === "col-span-1";
          return (
            <li
              className={`min-h-0 ${places[index]} ${rotates ? "motion-safe:animate-[abv-tile-in_700ms_cubic-bezier(0.23,1,0.32,1)]" : ""}`}
              // A new tile in a slot fades in; the same tile stays put.
              key={`${index}-${promotion.id}`}
            >
              <PromotionTile compact={small} fill promotion={promotion} visible />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PromotionTile({
  promotion,
  visible,
  fill = false,
  compact = false,
}: {
  promotion: PublicPromotion;
  visible: boolean;
  /** Fill the grid cell instead of having its own height. */
  fill?: boolean;
  /** A small grid tile: smaller text, no subtitle. */
  compact?: boolean;
}) {
  return (
    <Link
      className={`group relative flex overflow-hidden rounded-lg bg-[#101010] ${fill ? "h-full" : "min-h-64 sm:min-h-80"}`}
      href={promotion.linkPath}
      prefetch={false}
    >
      <Image
        alt=""
        className="abv-kenburns object-cover opacity-85"
        fill
        sizes={compact ? "(max-width: 1023px) 100vw, 25vw" : "(max-width: 767px) 100vw, 50vw"}
        src={promotion.imageUrl}
        unoptimized
      />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
      <span
        className={`relative z-10 mt-auto block max-w-md text-white transition duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
          compact ? "p-4" : "p-6 sm:p-8"
        } ${
          visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        {promotion.eyebrow && (
          <span className="block text-xs font-medium uppercase tracking-[0.15em] text-brand-gold">{promotion.eyebrow}</span>
        )}
        <span className={`mt-1 block font-semibold leading-tight ${compact ? "text-lg" : "text-2xl"}`}>{promotion.title}</span>
        {promotion.subtitle && !compact && <span className="mt-1 block text-sm text-white/80">{promotion.subtitle}</span>}
        {promotion.couponCode && (
          <span className="mt-2 block text-sm">
            Use code <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-semibold">{promotion.couponCode}</span>
          </span>
        )}
        <span
          className={`inline-flex rounded-full bg-white font-semibold text-foreground transition-transform group-hover:scale-105 ${
            compact ? "mt-3 px-3 py-1.5 text-xs" : "mt-4 px-4 py-2 text-sm"
          }`}
        >
          {promotion.buttonLabel}
        </span>
      </span>
    </Link>
  );
}
