"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/context/auth-context";

const dashboardPermissions = [
  "orders.read",
  "catalog.manage",
  "inventory.read",
  "customers.read",
];

function requiredPermissions(pathname: string): string[] {
  if (pathname === "/admin") return dashboardPermissions;
  if (pathname.startsWith("/admin/products") || pathname.startsWith("/admin/categories")) {
    return ["catalog.manage"];
  }
  if (pathname.startsWith("/admin/inventory")) return ["inventory.read"];
  if (pathname.startsWith("/admin/payments/bank-transfers")) return ["payments.verify"];
  if (pathname.startsWith("/admin/payments/refunds")) return ["refunds.create", "refunds.approve"];
  if (pathname.startsWith("/admin/orders") || pathname.startsWith("/admin/payments")) {
    return ["orders.read"];
  }
  if (pathname.startsWith("/admin/customers")) return ["customers.read"];
  if (pathname.startsWith("/admin/reviews")) return ["reviews.manage"];
  if (pathname.startsWith("/admin/roles")) return ["staff.manage"];
  if (pathname.startsWith("/admin/settings")) return ["settings.read", "delivery_zones.manage"];
  if (pathname.startsWith("/admin/reports")) return ["orders.read"];
  if (pathname.startsWith("/admin/finance")) return ["finance.read"];
  return [];
}

function AdminMessage({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="mx-auto grid min-h-64 w-full max-w-2xl content-center justify-items-start gap-4 rounded-lg border border-border bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold text-foreground">{title}</h1>
      <p className="max-w-prose text-sm leading-6 text-muted">{description}</p>
      {action}
    </section>
  );
}

export function AdminGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { account, loading } = useAuth();

  if (loading) {
    return (
      <div aria-busy className="mx-auto grid w-full max-w-[var(--content-width)] gap-4">
        <div className="h-8 w-56 animate-pulse rounded-md bg-border/60" />
        <div className="h-64 animate-pulse rounded-md bg-border/60" />
      </div>
    );
  }

  if (!account) {
    return (
      <AdminMessage
        action={<ButtonLink href="/login">Sign in</ButtonLink>}
        description="Sign in with an authorized staff account to access store administration."
        title="Staff sign-in required"
      />
    );
  }

  // Coupons and promotions still run on demo data; they arrive in Phase 3.
  if (pathname.startsWith("/admin/coupons") || pathname.startsWith("/admin/promotions")) {
    return (
      <AdminMessage
        action={<ButtonLink href="/admin" variant="outline">Back to dashboard</ButtonLink>}
        description="Coupons and promotions are coming in a later update. Until then, no discounts are offered on the store."
        title="Coming soon"
      />
    );
  }

  // Every staff member can manage their own two-step login.
  if (pathname.startsWith("/admin/security")) {
    const isStaff = account.roles.includes("admin") || account.roles.includes("manager");
    return isStaff ? <>{children}</> : (
      <AdminMessage description="This page is for store staff." title="Access restricted" />
    );
  }

  const required = requiredPermissions(pathname);
  if (
    required.length === 0 ||
    !required.some((permission) => account.permissions.includes(permission))
  ) {
    return (
      <AdminMessage
        description="Your staff account does not have permission to access this section."
        title="Access restricted"
      />
    );
  }

  if (
    pathname !== "/admin" &&
    !pathname.startsWith("/admin/products") &&
    !pathname.startsWith("/admin/categories") &&
    !pathname.startsWith("/admin/settings") &&
    !pathname.startsWith("/admin/customers") &&
    !pathname.startsWith("/admin/reviews") &&
    !pathname.startsWith("/admin/roles") &&
    !pathname.startsWith("/admin/inventory") &&
    !pathname.startsWith("/admin/orders") &&
    !pathname.startsWith("/admin/payments") &&
    !pathname.startsWith("/admin/reports") &&
    !pathname.startsWith("/admin/finance") &&
    !/^\/admin\/products\/[^/]+$/.test(pathname)
  ) {
    return (
      <AdminMessage
        description="Demo data is disabled. This section will become available when its production API integration is complete."
        title="Production data is not connected yet"
        action={
          <Link className="text-sm font-semibold text-brand-copper underline" href="/admin/settings">
            Manage live delivery rates
          </Link>
        }
      />
    );
  }

  return <>{children}</>;
}
