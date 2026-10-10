"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { Container } from "@/components/ui/Container";
import { useStorefrontState } from "@/context/StorefrontState";

const navigation = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/contact", label: "Contact" },
  { href: "/about", label: "About" },
  { href: "/register", label: "Sign Up" },
];

const quickLinks = [
  { href: "/wishlist", label: "Wishlist", icon: "heart" as const },
  { href: "/cart", label: "Cart", icon: "cart" as const },
  { href: "/account/orders", label: "Account", icon: "user" as const },
];

function getQuickLinkLabel(label: string, count: number) {
  return count > 0
    ? `${label}, ${count} ${count === 1 ? "item" : "items"}`
    : label;
}

export function StorefrontHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { cartItems, isHydrated, wishlistIds } = useStorefrontState();
  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);
  const quickLinkCounts: Record<string, number> = {
    Wishlist: wishlistIds.length,
    Cart: cartCount,
  };

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white">
      <Container wide className="flex min-h-[5rem] items-center justify-between gap-4 py-3 lg:min-h-[6.25rem]">
        <Link
          aria-label="Attractions by Vera home"
          className="shrink-0"
          href="/"
          onClick={closeMenu}
        >
          <Image
            alt="Attractions by Vera"
            className="h-auto w-[10.5rem] sm:w-[12rem] lg:w-[13.5rem]"
            height={94}
            priority
            src="/assets/abv-logo.png"
            width={400}
          />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex xl:gap-10">
          {navigation.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href === "/account/orders" &&
                pathname.startsWith("/account"));

            return (
              <Link
                aria-current={isActive ? "page" : undefined}
                className={`border-b py-1 text-sm font-semibold transition-colors hover:text-brand-copper ${
                  isActive
                    ? "border-foreground text-foreground"
                    : "border-transparent text-foreground"
                }`}
                href={item.href}
                key={item.label}
                prefetch={item.href === "/" ? undefined : false}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden min-w-0 items-center gap-5 xl:flex">
          <form action="/shop" className="relative w-64">
            <label className="sr-only" htmlFor="site-search">
              Search products
            </label>
            <input
              className="h-11 w-full rounded-md border border-transparent bg-surface py-2 pl-4 pr-11 text-sm placeholder:text-muted focus:border-brand-copper"
              id="site-search"
              name="q"
              placeholder="What are you looking for?"
              type="search"
            />
            <button
              aria-label="Search"
              className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-foreground hover:text-brand-copper"
              type="submit"
            >
              <Icon name="search" />
            </button>
          </form>
          <div className="flex items-center gap-4">
            {quickLinks.map((item) => (
              <Link
                aria-label={getQuickLinkLabel(
                  item.label,
                  isHydrated ? quickLinkCounts[item.label] : 0,
                )}
                className="relative inline-flex size-10 items-center justify-center text-foreground transition-colors hover:text-brand-copper"
                href={item.href}
                key={item.label}
                prefetch={false}
                title={item.label}
              >
                <Icon name={item.icon} className="size-6" />
                {isHydrated && quickLinkCounts[item.label] > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 top-0 inline-flex min-w-4 -translate-y-0.5 translate-x-0.5 items-center justify-center rounded-full bg-brand-copper px-1 text-[0.625rem] font-semibold leading-4 text-white"
                  >
                    {quickLinkCounts[item.label]}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 xl:hidden">
          {quickLinks.map((item) => (
            <Link
              aria-label={getQuickLinkLabel(
                item.label,
                isHydrated ? quickLinkCounts[item.label] : 0,
              )}
              className="relative inline-flex size-10 items-center justify-center text-foreground hover:text-brand-copper sm:size-11"
              href={item.href}
              key={item.label}
              prefetch={false}
              title={item.label}
            >
              <Icon name={item.icon} />
              {isHydrated && quickLinkCounts[item.label] > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 top-0 inline-flex min-w-4 -translate-y-0.5 translate-x-0.5 items-center justify-center rounded-full bg-brand-copper px-1 text-[0.625rem] font-semibold leading-4 text-white"
                >
                  {quickLinkCounts[item.label]}
                </span>
              )}
            </Link>
          ))}
          <button
            aria-controls="storefront-mobile-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex size-10 items-center justify-center rounded-md text-foreground hover:bg-surface sm:size-11"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>
      </Container>

      <div
        aria-hidden={!menuOpen}
        className={`absolute inset-x-0 top-full border-b border-border bg-white shadow-[var(--shadow-popover)] xl:hidden ${
          menuOpen ? "block" : "hidden"
        }`}
        id="storefront-mobile-navigation"
      >
        <Container className="py-4">
          <form action="/shop" className="relative mb-4">
            <label className="sr-only" htmlFor="mobile-site-search">
              Search products
            </label>
            <input
              className="h-11 w-full rounded-md border border-border bg-surface py-2 pl-4 pr-11 text-sm placeholder:text-muted focus:border-brand-copper"
              id="mobile-site-search"
              name="q"
              placeholder="What are you looking for?"
              type="search"
            />
            <button
              aria-label="Search"
              className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center"
              type="submit"
            >
              <Icon name="search" />
            </button>
          </form>
          <nav aria-label="Mobile navigation" className="grid">
            {navigation.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href === "/account/orders" &&
                  pathname.startsWith("/account"));

              return (
                <Link
                  aria-current={isActive ? "page" : undefined}
                  className={`border-t border-border py-3 text-sm font-medium hover:text-brand-copper ${
                    isActive ? "text-brand-copper" : "text-foreground"
                  }`}
                  href={item.href}
                  key={item.label}
                  prefetch={item.href === "/" ? undefined : false}
                  onClick={closeMenu}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </Container>
      </div>
    </header>
  );
}
