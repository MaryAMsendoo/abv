"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { ProductCard } from "@/components/storefront/home/ProductCard";
import { Rail } from "@/components/storefront/home/Rail";
import type { Product } from "@/types/product";

function parts(msLeft: number) {
  const total = Math.max(0, Math.floor(msLeft / 1000));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Time left until `endsAt`, ticking each second. Starts empty so the page
 * the server sends matches the first render in the browser.
 */
function Countdown({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (now === null) return <span className="text-sm font-medium text-white/90">Limited time</span>;
  const left = Date.parse(endsAt) - now;
  if (left <= 0) return <span className="text-sm font-medium text-white/90">Ending now</span>;
  const { days, hours, minutes, seconds } = parts(left);
  const units = [
    ...(days > 0 ? [{ value: String(days), label: days === 1 ? "day" : "days" }] : []),
    { value: pad(hours), label: "hrs" },
    { value: pad(minutes), label: "min" },
    { value: pad(seconds), label: "sec" },
  ];

  return (
    <span
      aria-label={`Ends in ${days > 0 ? `${days} ${days === 1 ? "day" : "days"}, ` : ""}${hours} hours and ${minutes} minutes`}
      className="flex items-center gap-1.5"
      role="timer"
    >
      <span className="mr-0.5 text-xs font-medium text-white/85 sm:text-sm">Ends in</span>
      {units.map((unit, index) => (
        <span className="flex items-center gap-1.5" key={unit.label}>
          {index > 0 && (
            <span aria-hidden="true" className="font-semibold text-white/70">
              :
            </span>
          )}
          <span aria-hidden="true" className="grid min-w-9 justify-items-center rounded-md bg-white px-1.5 py-1 leading-none text-brand-copper">
            <span className="text-sm font-bold tabular-nums sm:text-base">{unit.value}</span>
            <span className="mt-0.5 text-[0.5625rem] font-medium uppercase tracking-wide text-brand-copper/80">{unit.label}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * "Deals": products a Super Admin put on sale, with a live countdown to the
 * sale that ends first. Hidden when nothing is on sale.
 */
export function DealsSection({ products, priorityCount = 0 }: { products: Product[]; priorityCount?: number }) {
  const firstEnd = products
    .map((product) => product.saleEndsAt)
    .filter((value): value is string => Boolean(value))
    .sort((a, b) => Date.parse(a) - Date.parse(b))[0];
  if (products.length === 0 || !firstEnd) return null;

  return (
    <section aria-labelledby="deals-heading" className="py-6 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg bg-brand-copper px-4 py-3.5 text-white sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-full bg-white/15">
            <Icon className="size-5" name="tag" />
          </span>
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl" id="deals-heading">
            Deals
          </h2>
        </div>
        {/* A fixed-height slot (its own line on phones), so the boxes appearing
            after load don't push the products down. */}
        <div className="order-last flex min-h-11 w-full items-center sm:order-none sm:w-auto">
          <Countdown endsAt={firstEnd} />
        </div>
        <Link
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-1 text-sm font-semibold text-white hover:underline"
          href="/shop?sale=1"
          prefetch={false}
        >
          See all
          <Icon className="size-4" name="arrow-right" />
        </Link>
      </div>
      <Rail label="Deals">
        {products.map((product, index) => (
          <ProductCard key={product.id} priority={index < priorityCount} product={product} />
        ))}
      </Rail>
    </section>
  );
}
