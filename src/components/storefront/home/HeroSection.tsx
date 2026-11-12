"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { ButtonLink } from "@/components/ui/Button";
import type { PublicPromotion } from "@/services/promotionsApi";

const SLIDE_SECONDS = 6;

type HeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  buttonLabel: string;
  linkPath: string;
  imageUrl: string;
  couponCode: string | null;
};

/** Shown when no hero slides are live in Admin → Promotions. */
const DEFAULT_SLIDE: HeroSlide = {
  id: "default",
  eyebrow: "Attractions by Vera",
  title: "Pieces chosen with care",
  subtitle: "Bags, shoes, eyewear and more, delivered across Nigeria.",
  buttonLabel: "Shop now",
  linkPath: "/shop",
  imageUrl: "/assets/gucchi-bag.png",
  couponCode: null,
};

/**
 * The top of the homepage: the category list on large screens and the hero.
 * Slides come from Admin → Promotions ("Hero"); with none live, the default
 * slide shows. Several slides move on every few seconds (pausing on hover,
 * still for reduced motion), with dots to pick one.
 */
export function HeroSection({
  categories,
  slides = [],
}: {
  categories: { id: string; name: string; slug: string }[];
  slides?: PublicPromotion[];
}) {
  const all: HeroSlide[] = slides.length
    ? slides.map((slide) => ({
        id: slide.id,
        eyebrow: slide.eyebrow,
        title: slide.title,
        subtitle: slide.subtitle,
        buttonLabel: slide.buttonLabel,
        linkPath: slide.linkPath,
        imageUrl: slide.imageUrl,
        couponCode: slide.couponCode,
      }))
    : [DEFAULT_SLIDE];
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (all.length < 2 || paused || reducedMotion) return;
    const timer = setInterval(() => setActive((current) => (current + 1) % all.length), SLIDE_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [all.length, paused, reducedMotion]);

  const slide = all[Math.min(active, all.length - 1)]!;

  return (
    <section
      aria-label="Featured collections"
      className="grid gap-4 py-5 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-5 lg:py-7"
    >
      <nav aria-label="Shop by category" className="hidden border-r border-border pr-4 lg:block">
        <ul className="grid">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                className="flex min-h-9 items-center justify-between gap-2 px-2 text-sm text-foreground transition-colors hover:text-brand-copper"
                href={`/categories/${category.slug}`}
                prefetch={false}
              >
                {category.name}
                <Icon className="size-4 -rotate-90 text-muted" name="chevron-down" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div
        aria-roledescription={all.length > 1 ? "carousel" : undefined}
        className="relative isolate flex min-h-[19rem] overflow-hidden bg-[#101010] sm:min-h-[24rem] lg:min-h-[26rem]"
        onBlur={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_72%_50%,#333333_0%,#161616_43%,#101010_75%)]"
        />
        <div
          className="relative z-10 flex w-full flex-col items-start justify-center px-6 py-10 text-white motion-safe:animate-[abv-tile-in_600ms_cubic-bezier(0.23,1,0.32,1)] sm:w-[52%] sm:px-10 lg:px-12"
          key={`text-${slide.id}`}
        >
          {slide.eyebrow && (
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold">{slide.eyebrow}</p>
          )}
          <h1 className="mt-4 max-w-sm text-3xl font-semibold leading-tight tracking-tight [text-wrap:balance] sm:text-4xl lg:text-[2.75rem]">
            {slide.title}
          </h1>
          {slide.subtitle && <p className="mt-3 max-w-xs text-sm leading-6 text-white/75">{slide.subtitle}</p>}
          {slide.couponCode && (
            <p className="mt-3 text-sm">
              Use code <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-semibold">{slide.couponCode}</span>
            </p>
          )}
          <ButtonLink className="mt-6 min-h-10 px-5" href={slide.linkPath} variant="secondary">
            {slide.buttonLabel}
          </ButtonLink>
        </div>
        <Link
          aria-label={slide.title}
          className="absolute inset-y-0 right-0 hidden w-[50%] items-center justify-center overflow-hidden motion-safe:animate-[abv-tile-in_700ms_cubic-bezier(0.23,1,0.32,1)] sm:flex"
          href={slide.linkPath}
          key={`image-${slide.id}`}
          prefetch={false}
        >
          <span className="relative block h-[80%] w-[86%]">
            <Image
              alt=""
              className="object-contain drop-shadow-[0_24px_32px_rgb(0_0_0/0.4)]"
              fill
              priority={active === 0}
              sizes="(max-width: 1023px) 50vw, 40vw"
              src={slide.imageUrl}
              unoptimized={slide.id !== "default"}
            />
          </span>
        </Link>
        {all.length > 1 && (
          <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1">
            {all.map((entry, index) => (
              <button
                aria-current={index === active ? "true" : undefined}
                aria-label={`Show slide ${index + 1}: ${entry.title}`}
                className="grid size-6 place-items-center"
                key={entry.id}
                onClick={() => setActive(index)}
                type="button"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all ${
                    index === active ? "w-5 bg-brand-copper" : "w-1.5 bg-white/55 hover:bg-white"
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
