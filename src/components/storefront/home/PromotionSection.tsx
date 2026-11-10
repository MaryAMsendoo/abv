"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicPromotion } from "@/services/promotionsApi";

const SLIDE_SECONDS = 5;

/**
 * Promotion tiles from Admin → Promotions as a slideshow: one per screen on
 * phones, two side by side on larger screens. Slides move on by themselves
 * every few seconds (pausing while someone touches or hovers), can be
 * swiped, and the photos slowly zoom. No movement with reduced motion.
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
    <section
      aria-label="Promotions"
      aria-roledescription="carousel"
      className="py-4"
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
      {tiles.length > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {tiles.map((promotion, index) => (
            <button
              aria-current={index === active}
              aria-label={`Show promotion ${index + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === active ? "w-6 bg-brand-copper" : "w-2 bg-border hover:bg-muted"
              }`}
              key={promotion.id}
              onClick={() => goTo(index)}
              type="button"
            />
          ))}
        </div>
      )}
    </section>
  );
}

function PromotionTile({ promotion, visible }: { promotion: PublicPromotion; visible: boolean }) {
  return (
    <Link
      className="group relative flex min-h-64 overflow-hidden rounded-lg bg-[#101010] sm:min-h-80"
      href={promotion.linkPath}
      prefetch={false}
    >
      <Image
        alt=""
        className="abv-kenburns object-cover opacity-85"
        fill
        sizes="(max-width: 767px) 100vw, 50vw"
        src={promotion.imageUrl}
        unoptimized
      />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
      <span
        className={`relative z-10 mt-auto block max-w-md p-6 text-white transition duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none sm:p-8 ${
          visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        {promotion.eyebrow && (
          <span className="block text-xs font-medium uppercase tracking-[0.15em] text-brand-gold">{promotion.eyebrow}</span>
        )}
        <span className="mt-1 block text-2xl font-semibold leading-tight">{promotion.title}</span>
        {promotion.subtitle && <span className="mt-1 block text-sm text-white/80">{promotion.subtitle}</span>}
        {promotion.couponCode && (
          <span className="mt-2 block text-sm">
            Use code <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-semibold">{promotion.couponCode}</span>
          </span>
        )}
        <span className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-foreground transition-transform group-hover:scale-105">
          {promotion.buttonLabel}
        </span>
      </span>
    </Link>
  );
}
