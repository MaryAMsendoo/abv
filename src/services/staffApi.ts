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
    adminOnly: boolean;
  }>;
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

export async function updateManagerPermissions(
  permissionCodes: string[],
): Promise<void> {
  await api<void>("/admin/roles/manager/permissions", {
    method: "PATCH",
    body: JSON.stringify({ permissionCodes }),
  });
}

export async function createStaffInvitation(input: {
  fullName: string;
  email: string;
  phone: string;
  role: StaffRole;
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
