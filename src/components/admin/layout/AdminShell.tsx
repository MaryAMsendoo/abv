"use client";

import { useIsAdminHost } from "@/lib/admin-host";
import { IdleSignOut } from "@/components/admin/security/IdleSignOut";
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

/** A main menu entry that opens to show its pages. */
type AdminNavigationGroup = {
  label: string;
  icon: IconName;
  children: AdminNavigationItem[];
};

type AdminNavigationEntry = AdminNavigationItem | AdminNavigationGroup;

const navigation: AdminNavigationEntry[] = [
  { href: "/admin", label: "Dashboard", icon: "grid", permission: "orders.read" },
  {
    label: "Products",
    icon: "package",
    children: [
      { href: "/admin/products", label: "All products", icon: "package", permission: "catalog.manage" },
      { href: "/admin/products/costs", label: "Cost prices", icon: "chart", permission: "costs.view" },
      { href: "/admin/categories", label: "Categories", icon: "layers", permission: "catalog.manage" },
      { href: "/admin/inventory", label: "Stock", icon: "chart", permission: "inventory.read" },
      { href: "/admin/inventory/labels", label: "Labels", icon: "tag", permission: "inventory.read" },
      { href: "/admin/store/till#stock-check", label: "Stock check", icon: "chart", permission: ["inventory.read", "store_sales.review"] },
    ],
  },
  {
    label: "Orders",
    icon: "cart",
    children: [
      { href: "/admin/orders", label: "All orders", icon: "cart", permission: "orders.read" },
      { href: "/admin/orders/problems", label: "Order problems", icon: "cart", permission: "orders.read" },
    ],
  },
  {
    label: "Store sales",
    icon: "receipt",
    children: [
      { href: "/admin/store/sell", label: "New sale", icon: "receipt", permission: "store_sales.record" },
      { href: "/admin/store/till", label: "Till", icon: "receipt", permission: ["store_sales.record", "store_sales.review"] },
      { href: "/admin/store/sales", label: "Sales records", icon: "receipt", permission: "orders.read" },
      { href: "/admin/settings/pos", label: "POS terminals", icon: "settings", permission: "pos_terminals.manage" },
    ],
  },
  { href: "/admin/customers", label: "Customers", icon: "users", permission: "customers.read" },
  { href: "/admin/contact-messages", label: "Contact messages", icon: "megaphone", permission: "contact_messages.read" },
  {
    label: "Payments",
    icon: "shield",
    children: [
      { href: "/admin/payments", label: "All payments", icon: "shield", permission: "orders.read" },
      { href: "/admin/payments/bank-transfers", label: "Bank transfers", icon: "shield", permission: "payments.verify" },
      { href: "/admin/payments/refunds", label: "Refunds", icon: "shield", permission: ["refunds.create", "refunds.approve"] },
    ],
  },
  {
    label: "Marketing",
    icon: "megaphone",
    children: [
      { href: "/admin/promotions", label: "Promotions", icon: "layers", permission: "promotions.manage" },
      { href: "/admin/coupons", label: "Coupons", icon: "tag", permission: "coupons.manage" },
      { href: "/admin/reviews", label: "Reviews", icon: "star", permission: "reviews.manage" },
      { href: "/admin/messages", label: "Messages", icon: "megaphone", permission: "customers.message" },
    ],
  },
  {
    label: "Reports",
    icon: "chart",
    children: [
      { href: "/admin/reports", label: "Overview", icon: "chart", permission: "orders.read" },
      { href: "/admin/reports/categories", label: "By category", icon: "chart", permission: "orders.read" },
    ],
  },
  {
    label: "Finance",
    icon: "chart",
    children: [
      { href: "/admin/finance", label: "Overview", icon: "chart", permission: "finance.read" },
      { href: "/admin/finance/expenses", label: "Expenses", icon: "receipt", permission: "expenses.manage" },
    ],
  },
  { href: "/admin/roles", label: "Staff & roles", icon: "users", permission: "staff.manage" },
  {
    label: "Settings",
    icon: "settings",
    children: [
      { href: "/admin/settings", label: "General", icon: "settings", permission: ["settings.read", "delivery_zones.manage"] },
      { href: "/admin/settings/audit-log", label: "Audit log", icon: "shield", permission: ["settings.read", "staff.manage"] },
    ],
  },
];

function isGroup(entry: AdminNavigationEntry): entry is AdminNavigationGroup {
  return "children" in entry;
}

const allPages: AdminNavigationItem[] = navigation.flatMap((entry) => (isGroup(entry) ? entry.children : [entry]));

/**
 * The page the address belongs to: the most specific match, so
 * /admin/payments/refunds is "Refunds", not "All payments".
 */
function currentPage(pathname: string): AdminNavigationItem | undefined {
  return allPages
    .filter((item) =>
      item.href === "/admin" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`),
    )
    .sort((a, b) => b.href.length - a.href.length)[0];
}

function allowed(item: AdminNavigationItem, permissions: string[]): boolean {
  return (Array.isArray(item.permission) ? item.permission : [item.permission]).some((permission) =>
    permissions.includes(permission),
  );
}

function NavLink({
  item,
  active,
  nested = false,
  onNavigate,
}: {
  item: AdminNavigationItem;
  active: boolean;
  nested?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
        nested ? "min-h-10 pl-11" : ""
      } ${
        active
          ? "bg-white/12 text-white shadow-[inset_3px_0_0_var(--brand-gold)]"
          : "text-white/70 hover:bg-white/8 hover:text-white"
      }`}
      href={item.href}
      onClick={onNavigate}
      prefetch={item.href === "/admin" ? undefined : false}
    >
      {!nested && <Icon className="size-[1.125rem] shrink-0" name={item.icon} />}
      <span>{item.label}</span>
    </Link>
  );
}

function NavGroup({
  group,
  pages,
  activeHref,
  onNavigate,
}: {
  group: AdminNavigationGroup;
  pages: AdminNavigationItem[];
  activeHref: string | undefined;
  onNavigate?: () => void;
}) {
  const containsActive = pages.some((page) => page.href === activeHref);
  // Opens by itself on its own pages; the person can open or close it any time.
  const [open, setOpen] = useState(containsActive);
  useEffect(() => {
    if (containsActive) setOpen(true);
  }, [containsActive]);
  const panelId = `admin-nav-${group.label.toLowerCase().replace(/[^a-z]+/g, "-")}`;

  return (
    <li>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm font-medium transition-colors ${
          containsActive && !open ? "bg-white/12 text-white" : containsActive ? "text-white" : "text-white/70 hover:bg-white/8 hover:text-white"
        }`}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <Icon className="size-[1.125rem] shrink-0" name={group.icon} />
        <span className="flex-1">{group.label}</span>
        <Icon className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} name="chevron-down" />
      </button>
      {open && (
        <ul className="mt-1 grid gap-0.5" id={panelId}>
          {pages.map((page) => (
            <li key={page.href}>
              <NavLink active={page.href === activeHref} item={page} nested onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function AdminNavigation({
  pathname,
  permissions,
  onNavigate,
}: {
  pathname: string;
  permissions: string[];
  onNavigate?: () => void;
}) {
  const activeHref = currentPage(pathname)?.href;

  return (
    <nav aria-label="Admin navigation" className="px-3 py-5">
      <ul className="grid gap-1">
        {navigation.map((entry) => {
          if (!isGroup(entry)) {
            if (!allowed(entry, permissions)) return null;
            return (
              <li key={entry.href}>
                <NavLink active={entry.href === activeHref} item={entry} onNavigate={onNavigate} />
              </li>
            );
          }
          const pages = entry.children.filter((page) => allowed(page, permissions));
          if (pages.length === 0) return null;
          // Only one page allowed: a plain link, named after the group.
          if (pages.length === 1) {
            const only = { ...pages[0]!, label: entry.label, icon: entry.icon };
            return (
              <li key={entry.label}>
                <NavLink active={only.href === activeHref} item={only} onNavigate={onNavigate} />
              </li>
            );
          }
          return (
            <NavGroup activeHref={activeHref} group={entry} key={entry.label} onNavigate={onNavigate} pages={pages} />
          );
        })}
      </ul>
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
  // On the staff address the shop lives on the main address.
  const staffAddress = useIsAdminHost();
  const storefrontHref = staffAddress ? `https://${window.location.hostname.slice("admin.".length)}/` : "/";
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
      <div className="grid gap-1 border-t border-white/10 p-4">
        <Link
          className="inline-flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-white/75 hover:bg-white/8 hover:text-white"
          href="/admin/profile"
          onClick={onNavigate}
        >
          <Icon className="size-[1.125rem]" name="user" />
          My profile
        </Link>
        <a
          className="inline-flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-white/75 hover:bg-white/8 hover:text-white"
          href={storefrontHref}
          onClick={onNavigate}
        >
          <Icon className="size-[1.125rem]" name="arrow-right" />
          View storefront
        </a>
      </div>
    </div>
  );
}

function getCurrentSection(pathname: string) {
  if (pathname.startsWith("/admin/profile")) return "My profile";
  if (pathname.startsWith("/admin/security")) return "Security";
  return currentPage(pathname)?.label ?? "Dashboard";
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
                <Link
                  className="hidden max-w-48 truncate text-sm font-medium text-foreground hover:text-brand-copper sm:inline"
                  href="/admin/profile"
                  title="My profile"
                >
                  {account.fullName}
                </Link>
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
        {account && account.roles.some((role) => role !== "customer") && <IdleSignOut />}
        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8" id="admin-main-content">
          {logoutError && <p className="mb-4 text-sm text-danger" role="alert">{logoutError}</p>}
          {account?.pinSet === false &&
            (account.roles.includes("admin") || ["payments.verify", "refunds.create", "refunds.approve"].some((code) => account.permissions.includes(code))) &&
            pathname !== "/admin/security" && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-copper/30 bg-brand-copper/5 px-4 py-3">
              <p className="text-sm text-foreground">
                <span className="font-semibold">Set your transaction PIN.</span> Refunds, bank transfer approvals,
                money settings and staff changes are approved with it.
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
