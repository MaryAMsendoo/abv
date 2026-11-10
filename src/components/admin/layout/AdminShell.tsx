"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";
import { useAuth } from "@/context/auth-context";

type AdminNavigationItem = {
  href: string;
  label: string;
  icon: IconName;
  /** Shown when the account has this permission (or any of these). */
  permission: string | string[];
};

type AdminNavigationGroup = {
  label: string;
  items: AdminNavigationItem[];
};

const navigationGroups: AdminNavigationGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: "grid", permission: "orders.read" }],
  },
  {
    label: "Store management",
    items: [
      { href: "/admin/products", label: "Products", icon: "package", permission: "catalog.manage" },
      { href: "/admin/categories", label: "Categories", icon: "layers", permission: "catalog.manage" },
      { href: "/admin/inventory", label: "Inventory", icon: "chart", permission: "inventory.read" },
      { href: "/admin/orders", label: "Orders", icon: "cart", permission: "orders.read" },
      { href: "/admin/orders/problems", label: "Order problems", icon: "cart", permission: "orders.read" },
      { href: "/admin/customers", label: "Customers", icon: "users", permission: "customers.read" },
      { href: "/admin/payments", label: "Payments", icon: "shield", permission: "orders.read" },
      { href: "/admin/payments/bank-transfers", label: "Bank transfers", icon: "shield", permission: "payments.verify" },
      { href: "/admin/payments/refunds", label: "Refunds", icon: "shield", permission: ["refunds.create", "refunds.approve"] },
    ],
  },
  {
    label: "Marketing",
    items: [
      { href: "/admin/reviews", label: "Reviews", icon: "star", permission: "reviews.manage" },
      { href: "/admin/coupons", label: "Coupons", icon: "star", permission: "coupons.manage" },
      { href: "/admin/promotions", label: "Promotions", icon: "layers", permission: "promotions.manage" },
    ],
  },
  {
    label: "Insights & setup",
    items: [
      { href: "/admin/reports", label: "Reports", icon: "chart", permission: "orders.read" },
      { href: "/admin/finance", label: "Finance", icon: "chart", permission: "finance.read" },
      { href: "/admin/roles", label: "Roles", icon: "users", permission: "staff.manage" },
      {
        href: "/admin/settings",
        label: "Settings",
        icon: "settings",
        permission: ["settings.read", "delivery_zones.manage"],
      },
    ],
  },
];

function AdminNavigation({
  pathname,
  permissions,
  onNavigate,
}: {
  pathname: string;
  permissions: string[];
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin navigation" className="space-y-6 px-3 py-5">
      {navigationGroups.map((group) => {
        const items = group.items.filter((item) =>
          (Array.isArray(item.permission) ? item.permission : [item.permission]).some(
            (permission) => permissions.includes(permission),
          ),
        );
        if (items.length === 0) return null;

        return (
          <div key={group.label}>
            <h2 className="mb-2 px-3 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-white/45">
              {group.label}
            </h2>
            <ul className="grid gap-1">
              {items.map((item) => {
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
        );
      })}
    </nav>
  );
}

function AdminSidebar({
  pathname,
  permissions,
  onNavigate,
}: {
  pathname: string;
  permissions: string[];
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
        <AdminNavigation
          pathname={pathname}
          permissions={permissions}
          onNavigate={onNavigate}
        />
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
  const { account, logout } = useAuth();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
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
        <AdminSidebar pathname={pathname} permissions={account?.permissions ?? []} />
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
            <AdminSidebar
              pathname={pathname}
              permissions={account?.permissions ?? []}
              onNavigate={closeNavigation}
            />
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
            {account && (
              <>
                <span className="hidden max-w-48 truncate text-sm font-medium text-foreground sm:inline">
                  {account.fullName}
                </span>
                <Link
                  className="min-h-10 inline-flex items-center rounded-full border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                  href="/admin/security"
                >
                  Security
                </Link>
                <button
                  className="min-h-10 rounded-full border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                  onClick={async () => {
                    setLogoutError("");
                    try {
                      await logout();
                      window.location.assign("/login");
                    } catch {
                      setLogoutError("Could not sign out. Please try again.");
                    }
                  }}
                  type="button"
                >
                  Sign out
                </button>
              </>
            )}
          </div>
        </header>
        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8" id="admin-main-content">
          {logoutError && <p className="mb-4 text-sm text-danger" role="alert">{logoutError}</p>}
          {account?.roles.includes("admin") && account.mfaEnabled === false && pathname !== "/admin/security" && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3">
              <p className="text-sm text-foreground">
                <span className="font-semibold">Set up two-step login.</span> Refunds, bank transfer approvals, money
                settings and staff changes need it.
              </p>
              <Link
                className="inline-flex min-h-9 items-center rounded-md bg-brand-copper px-3 text-sm font-semibold text-white"
                href="/admin/security"
              >
                Set it up
              </Link>
            </div>
          )}
          {account?.mfaEnabled === true && account.pinSet === false && pathname !== "/admin/security" && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-copper/30 bg-brand-copper/5 px-4 py-3">
              <p className="text-sm text-foreground">
                <span className="font-semibold">Set your transaction PIN.</span> Then you sign in on this device with
                the PIN, and approve refunds and other money actions with it instead of the authenticator code.
              </p>
              <Link
                className="inline-flex min-h-9 items-center rounded-md bg-brand-copper px-3 text-sm font-semibold text-white"
                href="/admin/security"
              >
                Set PIN
              </Link>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
