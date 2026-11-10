"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/shared/Icon";
import { Reveal } from "@/components/storefront/home/Reveal";

type RailProps = {
  children: ReactNode;
  /** Accessible name for the scrolling list. */
  label: string;
  /** Width of each item, as Tailwind classes per screen size. */
  itemClassName?: string;
  /** Extra controls shown next to the arrows (e.g. "See all"). */
  actions?: ReactNode;
  heading?: ReactNode;
};

/**
 * One row of items that slides sideways: swipe on phones (each item snaps
 * into place), ‹ › buttons on larger screens. Items fade in one after
 * another when the row first comes into view.
 */
export function Rail({
  children,
  label,
  itemClassName = "w-[44%] sm:w-[31%] lg:w-[23%] xl:w-[18.5%]",
  actions,
  heading,
}: RailProps) {
  const scroller = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const update = useCallback(() => {
    const element = scroller.current;
    if (!element) return;
    setAtStart(element.scrollLeft <= 4);
    setAtEnd(element.scrollLeft + element.clientWidth >= element.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const element = scroller.current;
    if (!element) return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [update]);

  function scrollByPage(direction: 1 | -1) {
    const element = scroller.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * 0.85, behavior: "smooth" });
  }

  const items = Children.toArray(children);
  const scrollable = !(atStart && atEnd);

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5">
        <div className="min-w-0">{heading}</div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          {scrollable && (
            <div className="hidden gap-2 md:flex">
              <button
                aria-label="Scroll back"
                className="grid size-10 place-items-center rounded-full border border-border bg-white text-foreground transition hover:border-brand-copper hover:text-brand-copper disabled:opacity-35"
                disabled={atStart}
                onClick={() => scrollByPage(-1)}
                type="button"
              >
                <Icon className="size-4 rotate-180" name="arrow-right" />
              </button>
              <button
                aria-label="Scroll forward"
                className="grid size-10 place-items-center rounded-full border border-border bg-white text-foreground transition hover:border-brand-copper hover:text-brand-copper disabled:opacity-35"
                disabled={atEnd}
                onClick={() => scrollByPage(1)}
                type="button"
              >
                <Icon className="size-4" name="arrow-right" />
              </button>
            </div>
          )}
        </div>
      </div>
      <ul
        aria-label={label}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 [scroll-padding-inline:1rem] [scrollbar-width:none] sm:-mx-6 sm:gap-4 sm:px-6 sm:[scroll-padding-inline:1.5rem] lg:mx-0 lg:px-0 lg:[scroll-padding-inline:0] [&::-webkit-scrollbar]:hidden"
        onScroll={update}
        ref={scroller}
      >
        {items.map((child, index) => (
          <li className={`shrink-0 snap-start ${itemClassName}`} key={index}>
            <Reveal index={index}>{child}</Reveal>
          </li>
        ))}
      </ul>
    </div>
  );
}
