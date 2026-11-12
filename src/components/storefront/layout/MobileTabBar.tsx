"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/shared/Icon";
import { useStorefrontState } from "@/context/StorefrontState";
import { useAuth } from "@/context/auth-context";

type Tab = { href: string; label: string; icon: IconName; active: (path: string) => boolean };

/**
 * The bar of five tabs along the bottom of phone screens, like shopping
 * apps. Everything else stays in the header's menu. Hidden from 768px up,
 * where the header shows these links itself.
 */
export function MobileTabBar() {
  const pathname = usePathname();
  const { cartCount, isHydrated } = useStorefrontState();
  const { account } = useAuth();

  const tabs: Tab[] = [
    { href: "/", label: "Home", icon: "home", active: (path) => path === "/" },
    {
      href: "/shop",
      label: "Shop",
      icon: "bag",
      active: (path) => path === "/shop" || path.startsWith("/products/"),
    },
    {
      href: "/categories",
      label: "Categories",
      icon: "grid",
      active: (path) => path === "/categories" || path.startsWith("/categories/"),
    },
    account
      ? { href: "/account", label: "Account", icon: "user", active: (path) => path.startsWith("/account") }
      : {
          href: "/login",
          label: "Sign in",
          icon: "user",
          active: (path) => path === "/login" || path === "/register",
        },
    { href: "/cart", label: "Cart", icon: "cart", active: (path) => path === "/cart" },
  ];

  return (
    <>
      {/* Keeps the end of the page clear of the bar. */}
      <div aria-hidden="true" className="h-[calc(4rem+env(safe-area-inset-bottom,0px))] md:hidden" />
      <nav
        aria-label="Quick links"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur md:hidden"
      >
        <ul className="grid h-16 grid-cols-5">
          {tabs.map((tab) => {
            const active = tab.active(pathname);
            const count = tab.href === "/cart" && isHydrated ? cartCount : 0;
            return (
              <li key={tab.href}>
                <Link
                  aria-current={active ? "page" : undefined}
                  aria-label={count > 0 ? `${tab.label}, ${count} ${count === 1 ? "item" : "items"}` : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium transition-colors ${
                    active ? "text-brand-copper" : "text-foreground hover:text-brand-copper"
                  }`}
                  href={tab.href}
                  prefetch={tab.href === "/" ? undefined : false}
                >
                  <span className="relative">
                    <Icon className="size-6" name={tab.icon} />
                    {count > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-2.5 -top-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-brand-copper px-1 text-[0.625rem] font-semibold leading-4 text-white"
                      >
                        {count > 99 ? "99+" : count}
                      </span>
                    )}
                  </span>
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
