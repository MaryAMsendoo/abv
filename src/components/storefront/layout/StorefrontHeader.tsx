"use client";

import { usePublicSettings } from "@/lib/public-settings";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { Container } from "@/components/ui/Container";
import { useStorefrontState } from "@/context/StorefrontState";
import { OPEN_ACCOUNT_MENU } from "@/components/storefront/account/AccountShell";
import { useAuth } from "@/context/auth-context";

const baseNavigation = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/categories", label: "Categories" },
  { href: "/contact", label: "Contact" },
  { href: "/about", label: "About" },
];

// On phones these sit in the bottom bar (MobileTabBar), so the menu and the
// top icons leave them out there.
const IN_TAB_BAR = new Set(["/", "/shop", "/categories", "/cart"]);

const quickLinks = [
  { href: "/wishlist", label: "Wishlist", icon: "heart" as const },
  { href: "/cart", label: "Cart", icon: "cart" as const },
];

const accountMenuLinks = [
  { href: "/account", label: "My Account" },
  { href: "/account/orders", label: "My Orders" },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/addresses", label: "Address Book" },
  { href: "/account/security", label: "Security" },
];

function getQuickLinkLabel(label: string, count: number) {
  return count > 0
    ? `${label}, ${count} ${count === 1 ? "item" : "items"}`
    : label;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function StorefrontHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const inAccount = pathname === "/account" || pathname.startsWith("/account/");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { cartCount, isHydrated, wishlistIds } = useStorefrontState();
  const { account, loading, logout } = useAuth();
  const wishlistEnabled = usePublicSettings().wishlist_enabled;
  const visibleQuickLinks = quickLinks.filter((item) => wishlistEnabled || item.href !== "/wishlist");
  const isStaff = account?.roles?.some(
    (role) => role === "admin" || role === "manager",
  );

  const quickLinkCounts: Record<string, number> = {
    Wishlist: wishlistIds.length,
    Cart: cartCount,
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  // Close dropdown on route change
  useEffect(() => {
    setDropdownOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  function closeMenu() {
    setMenuOpen(false);
  }

  const navItems = [
    ...baseNavigation,
    ...(account ? [] : [{ href: "/register", label: "Sign Up" }]),
  ];

  const initials = account?.fullName ? getInitials(account.fullName) : "?";
  const firstName = account?.fullName
    ? account.fullName.split(" ")[0]
    : account?.email?.split("@")[0] ?? "Account";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white">
      <Container
        wide
        className="flex min-h-[5rem] items-center justify-between gap-4 py-3 lg:min-h-[6.25rem]"
      >
        {/* Logo */}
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

        {/* Desktop nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex xl:gap-10">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(`${item.href}/`));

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

        {/* Desktop right area */}
        <div className="hidden min-w-0 items-center gap-5 xl:flex">
          {/* Search */}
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
            {/* Wishlist + Cart icons */}
            {visibleQuickLinks.map((item) => (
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

            {/* Admin badge */}
            {isStaff && (
              <Link
                className="rounded-md border border-brand-gold bg-brand-gold/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-900 transition-colors hover:bg-brand-gold/20"
                href="/admin"
              >
                Admin
              </Link>
            )}

            {/* Auth area */}
            {loading ? (
              <div className="h-9 w-9 animate-pulse rounded-full bg-surface" />
            ) : account ? (
              /* Signed-in: avatar button + dropdown */
              <div className="relative" ref={dropdownRef}>
                <button
                  aria-expanded={dropdownOpen}
                  aria-haspopup="true"
                  aria-label={`Account menu for ${firstName}`}
                  className="flex items-center gap-2 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-copper"
                  onClick={() => setDropdownOpen((o) => !o)}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex size-9 items-center justify-center rounded-full bg-brand-copper text-xs font-bold text-white"
                  >
                    {initials}
                  </span>
                  <span className="hidden text-sm font-medium text-foreground xl:block">
                    {firstName}
                  </span>
                  <Icon
                    className={`hidden size-4 text-muted transition-transform xl:block ${
                      dropdownOpen ? "rotate-180" : ""
                    }`}
                    name="chevron-down"
                  />
                </button>

                {dropdownOpen && (
                  <div
                    className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-lg border border-border bg-white shadow-[var(--shadow-popover)]"
                    role="menu"
                  >
                    <div className="border-b border-border px-4 py-3">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {account.fullName || firstName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted truncate">
                        {account.email}
                      </p>
                    </div>
                    <ul className="py-1">
                      {accountMenuLinks.map((link) => (
                        <li key={link.href}>
                          <Link
                            className="flex items-center px-4 py-2.5 text-sm text-foreground hover:bg-surface hover:text-brand-copper"
                            href={link.href}
                            prefetch={false}
                            role="menuitem"
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="border-t border-border py-1">
                      <button
                        className="flex w-full items-center px-4 py-2.5 text-sm font-medium text-danger hover:bg-surface"
                        onClick={() => void logout()}
                        role="menuitem"
                        type="button"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Signed-out: Sign In link */
              <Link
                className="border-l border-border pl-4 text-xs font-semibold text-foreground hover:text-brand-copper"
                href="/login"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        {/* Mobile icon bar */}
        <div className="flex items-center gap-1 xl:hidden">
          {visibleQuickLinks.map((item) => (
            <Link
              aria-label={getQuickLinkLabel(
                item.label,
                isHydrated ? quickLinkCounts[item.label] : 0,
              )}
              className={`relative size-10 items-center justify-center text-foreground hover:text-brand-copper sm:size-11 ${
                IN_TAB_BAR.has(item.href) ? "hidden md:inline-flex" : "inline-flex"
              }`}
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
            aria-controls={inAccount ? "account-menu-panel" : "storefront-mobile-navigation"}
            aria-expanded={inAccount ? undefined : menuOpen}
            aria-label={inAccount ? "Open the account menu" : menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex size-10 items-center justify-center rounded-md text-foreground hover:bg-surface sm:size-11"
            onClick={() => {
              // On account pages this opens the account's own menu (AccountShell).
              if (inAccount) window.dispatchEvent(new Event(OPEN_ACCOUNT_MENU));
              else setMenuOpen((open) => !open);
            }}
            type="button"
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>
      </Container>

      {/* Mobile drawer */}
      <div
        aria-hidden={!menuOpen}
        className={`absolute inset-x-0 top-full border-b border-border bg-white shadow-[var(--shadow-popover)] xl:hidden ${
          menuOpen ? "block" : "hidden"
        }`}
        id="storefront-mobile-navigation"
      >
        <Container className="py-4">
          {/* Mobile search */}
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
            {navItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(`${item.href}/`));

              return (
                <Link
                  aria-current={isActive ? "page" : undefined}
                  className={`border-t border-border py-3 text-sm font-medium hover:text-brand-copper ${
                    isActive ? "text-brand-copper" : "text-foreground"
                  } ${IN_TAB_BAR.has(item.href) ? "md:block hidden" : "block"}`}
                  href={item.href}
                  key={item.label}
                  prefetch={item.href === "/" ? undefined : false}
                  onClick={closeMenu}
                >
                  {item.label}
                </Link>
              );
            })}

            {isStaff && (
              <Link
                className="border-t border-border py-3 text-sm font-semibold text-brand-copper"
                href="/admin"
                onClick={closeMenu}
              >
                Admin Dashboard
              </Link>
            )}

            {/* Mobile auth section */}
            {account ? (
              <div className="border-t border-border pt-4">
                {/* Who's signed in; the account pages have their own menu. */}
                <Link
                  aria-label={`My account: ${account.fullName || firstName}`}
                  className="mb-2 flex items-center gap-3 rounded-md py-1 hover:text-brand-copper"
                  href="/account"
                  onClick={closeMenu}
                  prefetch={false}
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-copper text-xs font-bold text-white"
                  >
                    {initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {account.fullName || firstName}
                    </span>
                    <span className="block truncate text-xs text-muted">{account.email}</span>
                  </span>
                </Link>
                <button
                  className="mt-2 w-full rounded-md border border-border py-2.5 text-sm font-semibold text-danger"
                  onClick={() => {
                    closeMenu();
                    void logout();
                  }}
                  type="button"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex gap-4 border-t border-border pt-4">
                <Link
                  className="text-sm font-semibold text-brand-copper"
                  href="/login"
                  onClick={closeMenu}
                >
                  Sign In
                </Link>
                <Link
                  className="text-sm font-semibold text-foreground"
                  href="/register"
                  onClick={closeMenu}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </nav>
        </Container>
      </div>
    </header>
  );
}
