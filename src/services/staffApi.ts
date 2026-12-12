import { api } from "@/lib/api";

export type StaffRole = "admin" | "manager";
export type StaffStatus = "active" | "disabled";

export type StaffAccount = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  status: StaffStatus;
  role: StaffRole;
  createdAt: string;
  /** What this person can do (a Super Admin has every permission). */
  permissions: string[];
};

export type StaffInvitation = {
  id: string;
  fullName: string;
  email: string;
  role: StaffRole;
  expiresAt: string;
  createdAt: string;
};

export type StaffOverview = {
  staff: StaffAccount[];
  invitations: StaffInvitation[];
};

export type StaffRoleConfiguration = {
  roles: Array<{
    name: StaffRole;
    memberCount: number;
    permissions: string[];
  }>;
  permissions: Array<{
    code: string;
    description: string;
    /** Super Admin only: can never be given to a sub admin. */
    adminOnly: boolean;
  }>;
  presets: Array<{ id: string; label: string; description: string; permissions: string[] }>;
};

export type InvitationDelivery =
  | { status: "sent" }
  | {
      status: "manual_link";
      reason: "email_not_configured" | "email_delivery_failed";
      invitationUrl: string;
    };

export async function fetchStaffOverview(): Promise<StaffOverview> {
  return api<StaffOverview>("/admin/staff");
}

export async function fetchStaffRoleConfiguration(): Promise<StaffRoleConfiguration> {
  return api<StaffRoleConfiguration>("/admin/roles");
}

/** Replaces one sub admin's permissions. */
export async function updateStaffPermissions(staffId: string, permissionCodes: string[]): Promise<string[]> {
  const { data } = await api<{ data: { permissions: string[] } }>(
    `/admin/staff/${encodeURIComponent(staffId)}/permissions`,
    { method: "PUT", body: JSON.stringify({ permissionCodes }) },
  );
  return data.permissions;
}

/** Plain-language names for permission codes. */
export const PERMISSION_LABELS: Record<string, string> = {
  "catalog.manage": "Products, photos and categories",
  "inventory.read": "View stock",
  "inventory.adjust": "Adjust stock",
  "orders.read": "View orders",
  "orders.decide": "Accept, reject or cancel orders",
  "orders.fulfill": "Dispatch and mark orders delivered",
  "orders.cod.collect": "Record cash collected (old cash-on-delivery orders)",
  "customers.read": "View customers",
  "delivery_zones.manage": "Delivery fees by state",
  "payments.verify": "Check bank transfers",
  "finance.read": "Finance page",
  "settings.read": "View settings",
  "settings.manage": "Change settings",
  "staff.manage": "Staff and permissions",
  "reviews.manage": "Moderate reviews",
  "refunds.create": "Refund orders",
  "refunds.approve": "Record bank refunds",
  "coupons.manage": "Coupon codes",
  "promotions.manage": "Homepage promotions",
  "products.discount": "Product discounts",
  "store_sales.record": "Open a till and record in-store sales",
  "store_sales.discount": "Give in-store discounts",
  "store_sales.review": "Review every till and check POS slips",
  "pos_terminals.manage": "Add and edit POS terminals",
  "costs.view": "Cost prices, profit and margin",
  "expenses.manage": "Record expenses and see profit after expenses",
  "store_controls.approve": "Approve stock reductions and accept short tills",
  "contact_messages.read": "Read messages from the Contact page",
};

export function permissionLabel(code: string): string {
  return PERMISSION_LABELS[code] ?? code;
}

export async function createStaffInvitation(input: {
  fullName: string;
  email: string;
  phone: string;
  role: StaffRole;
  /** A sub admin's starting permissions. */
  permissionCodes?: string[];
}): Promise<{
  invitation: { id: string; email: string; role: StaffRole; expiresAt: string };
  delivery: InvitationDelivery;
}> {
  return api("/admin/staff/invitations", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function revokeStaffInvitation(invitationId: string): Promise<void> {
  await api<void>(`/admin/staff/invitations/${encodeURIComponent(invitationId)}`, {
    method: "DELETE",
  });
}

export async function updateStaffRole(
  staffId: string,
  role: StaffRole,
): Promise<void> {
  await api<void>(`/admin/staff/${encodeURIComponent(staffId)}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export async function updateStaffStatus(
  staffId: string,
  status: StaffStatus,
): Promise<void> {
  await api<void>(`/admin/staff/${encodeURIComponent(staffId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function acceptStaffInvitation(input: {
  token: string;
  password: string;
}): Promise<void> {
  await api<void>("/staff/invitations/accept", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
