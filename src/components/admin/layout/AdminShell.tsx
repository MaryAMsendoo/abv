"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";

type AdminNavigationItem = {
  href: string;
  label: string;
  icon: IconName;
};

type AdminNavigationGroup = {
  label: string;
  items: AdminNavigationItem[];
};

const navigationGroups: AdminNavigationGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: "grid" }],
  },
  {
    label: "Store management",
    items: [
      { href: "/admin/products", label: "Products", icon: "package" },
      { href: "/admin/categories", label: "Categories", icon: "layers" },
      { href: "/admin/inventory", label: "Inventory", icon: "chart" },
      { href: "/admin/orders", label: "Orders", icon: "cart" },
      { href: "/admin/customers", label: "Customers", icon: "users" },
      { href: "/admin/payments", label: "Payments", icon: "shield" },
    ],
  },
  {
    label: "Marketing",
    items: [
      { href: "/admin/coupons", label: "Coupons", icon: "tag" },
      { href: "/admin/promotions", label: "Promotions", icon: "megaphone" },
      { href: "/admin/reviews", label: "Reviews", icon: "star" },
    ],
  },
  {
    label: "Insights & setup",
    items: [
      { href: "/admin/reports", label: "Reports", icon: "chart" },
      { href: "/admin/roles", label: "Roles", icon: "users" },
      { href: "/admin/settings", label: "Settings", icon: "settings" },
    ],
  },
];

function AdminNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin navigation" className="space-y-6 px-3 py-5">
      {navigationGroups.map((group) => (
        <div key={group.label}>
          <h2 className="mb-2 px-3 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-white/45">
            {group.label}
          </h2>
          <ul className="grid gap-1">
            {group.items.map((item) => {
              const isActive =
                item.href === "/admin"
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    aria-current={isActive ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-white/12 text-white shadow-[inset_3px_0_0_var(--brand-gold)]"
                        : "text-white/70 hover:bg-white/8 hover:text-white"
                    }`}
                    href={item.href}
                    prefetch={item.href === "/admin" ? undefined : false}
                    onClick={onNavigate}
                  >
                    <Icon className="size-[1.125rem] shrink-0" name={item.icon} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function AdminSidebar({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-white/10 px-5 py-5">
        <Link
          aria-label="Attractions by Vera admin dashboard"
          className="inline-flex rounded-sm bg-white px-3 py-2"
          href="/admin"
          onClick={onNavigate}
        >
          <Image
            alt="Attractions by Vera"
            className="h-auto w-44"
            height={94}
            src="/assets/abv-logo.png"
            width={400}
          />
        </Link>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-brand-gold">
          Store administration
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <AdminNavigation pathname={pathname} onNavigate={onNavigate} />
      </div>
      <div className="border-t border-white/10 p-4">
        <Link
          className="inline-flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-white/75 hover:bg-white/8 hover:text-white"
          href="/"
          onClick={onNavigate}
        >
          <Icon className="size-[1.125rem]" name="arrow-right" />
          View storefront
        </Link>
      </div>
    </div>
  );
}

function getCurrentSection(pathname: string) {
  const route = navigationGroups
    .flatMap((group) => group.items)
    .find((item) =>
      item.href === "/admin"
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`),
    );

  return route?.label ?? "Dashboard";
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const navigationToggleRef = useRef<HTMLButtonElement>(null);
  const mobileNavigationRef = useRef<HTMLElement>(null);
  const wasNavigationOpen = useRef(false);

  useEffect(() => {
    if (navigationOpen) {
      wasNavigationOpen.current = true;
      mobileNavigationRef.current
        ?.querySelector<HTMLAnchorElement>("a[href]")
        ?.focus();
      return;
    }

    if (wasNavigationOpen.current) {
      wasNavigationOpen.current = false;
      navigationToggleRef.current?.focus();
    }
  }, [navigationOpen]);

  useEffect(() => {
    if (!navigationOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNavigationOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [navigationOpen]);

  function closeNavigation() {
    setNavigationOpen(false);
  }

  return (
    <div className="min-h-screen bg-surface-subtle lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        className="sr-only z-50 rounded-md bg-white px-4 py-2 text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        href="#admin-main-content"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-[#171719] text-white lg:flex">
        <AdminSidebar pathname={pathname} />
      </aside>

      <div
        aria-hidden={!navigationOpen}
        className={`fixed inset-0 z-50 transition-[visibility] duration-300 ease-out motion-reduce:transition-none lg:hidden ${
          navigationOpen ? "visible" : "invisible pointer-events-none"
        }`}
      >
          <button
            aria-label="Dismiss admin navigation"
            className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ease-out motion-reduce:transition-none ${
              navigationOpen ? "opacity-100" : "opacity-0"
            }`}
            onClick={closeNavigation}
            type="button"
          />
          <aside
            aria-label="Admin dashboard navigation"
            className={`relative z-10 h-full w-[min(19rem,85vw)] bg-[#171719] text-white shadow-[var(--shadow-popover)] transition-transform duration-300 ease-out motion-reduce:transition-none ${
              navigationOpen ? "translate-x-0" : "-translate-x-full"
            }`}
            id="admin-mobile-navigation"
            ref={mobileNavigationRef}
          >
            <AdminSidebar pathname={pathname} onNavigate={closeNavigation} />
          </aside>
      </div>

      <div className="flex min-h-screen min-w-0 flex-col lg:col-start-2">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-controls="admin-mobile-navigation"
              aria-expanded={navigationOpen}
              aria-label={navigationOpen ? "Close admin navigation" : "Open admin navigation"}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-border text-foreground hover:bg-surface lg:hidden"
              onClick={() => setNavigationOpen((open) => !open)}
              ref={navigationToggleRef}
              type="button"
            >
              <Icon name={navigationOpen ? "close" : "menu"} />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-muted">Attractions by Vera</p>
              <p className="truncate text-sm font-semibold text-foreground">
                {getCurrentSection(pathname)}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden rounded-full border border-brand-copper/20 bg-brand-copper/5 px-3 py-1.5 text-xs font-semibold text-brand-copper sm:inline-flex">
              Prototype · Mock data
            </span>
            <span
              aria-label="Admin demo profile"
              className="inline-flex size-9 items-center justify-center rounded-full bg-surface text-foreground"
            >
              <Icon className="size-[1.125rem]" name="user" />
            </span>
          </div>
        </header>
        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8" id="admin-main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
