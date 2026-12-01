"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";
import { STAFF } from "./data";
import { PrototypeStoreProvider } from "./store";

const NAV: Array<{ href: string; label: string; icon: IconName; isNew?: boolean }> = [
  { href: "/prototype", label: "About this prototype", icon: "grid" },
  { href: "/prototype/sell", label: "New store sale", icon: "bag", isNew: true },
  { href: "/prototype/sales", label: "Sales records", icon: "receipt", isNew: true },
  { href: "/prototype/cash-up", label: "End-of-day cash-up", icon: "lock", isNew: true },
  { href: "/prototype/stock", label: "Stock", icon: "package" },
  { href: "/prototype/reports/categories", label: "Category reports", icon: "chart", isNew: true },
  { href: "/prototype/finance", label: "Finance", icon: "chart" },
  { href: "/prototype/products/cost-price", label: "Product cost price", icon: "tag", isNew: true },
];

function active(pathname: string, href: string) {
  return href === "/prototype" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-5 py-5">
        <span className="inline-flex rounded-sm bg-white px-3 py-2">
          <Image alt="Attractions by Vera" className="h-auto w-44" height={94} src="/assets/abv-logo.png" width={400} />
        </span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-brand-gold">Prototype · sample data</p>
      </div>
      <nav aria-label="Prototype navigation" className="flex-1 overflow-y-auto px-3 py-5">
        <ul className="grid gap-1">
          {NAV.map((entry) => {
            const current = active(pathname, entry.href);
            return (
              <li key={entry.href}>
                <Link
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                    current ? "bg-white/12 text-white shadow-[inset_3px_0_0_var(--brand-gold)]" : "text-white/70 hover:bg-white/8 hover:text-white"
                  }`}
                  href={entry.href}
                  onClick={onNavigate}
                >
                  <Icon className="size-[1.125rem] shrink-0" name={entry.icon} />
                  <span className="flex-1">{entry.label}</span>
                  {entry.isNew && (
                    <span className="rounded-full bg-brand-gold/20 px-2 py-0.5 text-[0.6875rem] font-semibold text-brand-gold">New</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** The admin frame (dark menu, white header) without needing a staff sign-in. */
export function PrototypeShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const title = [...NAV].sort((a, b) => b.href.length - a.href.length).find((entry) => active(pathname, entry.href))?.label;

  return (
    <div className="admin-app min-h-screen bg-surface-subtle lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-[#171719] text-white lg:block">
        <Sidebar pathname={pathname} />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-black/55" onClick={() => setOpen(false)} type="button" />
          <aside className="relative h-full w-[min(19rem,85vw)] bg-[#171719] text-white">
            <Sidebar onNavigate={() => setOpen(false)} pathname={pathname} />
          </aside>
        </div>
      )}
      <div className="flex min-h-screen min-w-0 flex-col lg:col-start-2">
        <div className="bg-brand-copper px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">
          Prototype for review — sample data only. Changes last until you refresh the page.
        </div>
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-label="Open menu"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-border lg:hidden"
              onClick={() => setOpen(true)}
              type="button"
            >
              <Icon name="menu" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-muted">Attractions by Vera</p>
              <p className="truncate text-sm font-semibold text-foreground">{title ?? "Prototype"}</p>
            </div>
          </div>
          <p className="hidden text-sm text-foreground sm:block">
            <span className="font-medium">{STAFF.name}</span> <span className="text-muted">· {STAFF.role}</span>
          </p>
        </header>
        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">
          <PrototypeStoreProvider>{children}</PrototypeStoreProvider>
        </main>
      </div>
    </div>
  );
}
