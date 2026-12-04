"use client";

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
  if (pathname.startsWith("/admin/contact-messages")) return ["contact_messages.read"];
  if (pathname.startsWith("/admin/reviews")) return ["reviews.manage"];
  if (pathname.startsWith("/admin/roles")) return ["staff.manage"];
  if (pathname.startsWith("/admin/store/sales")) return ["orders.read"];
  if (pathname.startsWith("/admin/store/sell")) return ["store_sales.record"];
  // The Till page also holds the stock check, for stock staff.
  if (pathname.startsWith("/admin/store/till")) return ["store_sales.record", "store_sales.review", "inventory.read"];
  if (pathname.startsWith("/admin/settings/pos")) return ["pos_terminals.manage"];
  if (pathname.startsWith("/admin/settings/audit-log")) return ["settings.read", "staff.manage"];
  if (pathname.startsWith("/admin/settings")) return ["settings.read", "delivery_zones.manage"];
  if (pathname.startsWith("/admin/reports")) return ["orders.read"];
  if (pathname.startsWith("/admin/finance")) return ["finance.read"];
  if (pathname.startsWith("/admin/coupons")) return ["coupons.manage"];
  if (pathname.startsWith("/admin/promotions")) return ["promotions.manage"];
  if (pathname.startsWith("/admin/messages")) return ["customers.message"];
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
        description="Sign in with your staff account."
        title="Staff sign-in required"
      />
    );
  }

  // Every staff member can manage their own two-step login and profile.
  if (pathname.startsWith("/admin/security") || pathname.startsWith("/admin/profile")) {
    const isStaff = account.roles.includes("admin") || account.roles.includes("manager");
    return isStaff ? <>{children}</> : (
      <AdminMessage description="This page is for store staff." title="Access restricted" />
    );
  }

  // Every staff account needs two-step login on before using the admin (the
  // server refuses too). Security and My profile stay open to turn it on.
  const isStaff = account.roles.some((role) => role !== "customer");
  if (isStaff && account.mfaEnabled === false) {
    return (
      <AdminMessage
        action={<ButtonLink href="/admin/security">Turn on two-step login</ButtonLink>}
        description="Every staff account needs two-step login before using the admin, so a password on its own is never enough to get in. It takes two minutes with an authenticator app on your phone."
        title="Turn on two-step login first"
      />
    );
  }

  const required = requiredPermissions(pathname);
  if (
    required.length === 0 ||
    !required.some((permission) => account.permissions.includes(permission))
  ) {
    return (
      <AdminMessage
        description="You don't have access to this page. Ask the Super Admin if you need it."
        title="Access restricted"
      />
    );
  }

  // Every section listed in requiredPermissions runs on live data; a path
  // not listed there is refused above, so no separate "live" list is needed.
  return <>{children}</>;
}
