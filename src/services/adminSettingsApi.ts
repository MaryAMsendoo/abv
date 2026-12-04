import { api } from "@/lib/api";

export type SettingInput =
  | "text"
  | "email"
  | "tel"
  | "textarea"
  | "boolean"
  | "number"
  | "choices"
  | "bank_account";

export type AdminSetting = {
  key: string;
  group: "store" | "features" | "payments" | string;
  label: string;
  description: string;
  input: SettingInput;
  value: unknown;
  defaultValue: unknown;
  isDefault: boolean;
  sensitive: boolean;
  public: boolean;
  /** For "number" settings. */
  range?: { min: number; max: number; unit: string };
  /** For "choices" settings. */
  options?: { value: string; label: string }[];
  updatedAt: string | null;
  updatedByName: string | null;
};

export type AdminSettingChange = {
  id: string;
  key: string;
  label: string;
  previousValue: unknown;
  newValue: unknown;
  changedByName: string;
  reason: string | null;
  createdAt: string;
};

export async function fetchAdminSettings(): Promise<{
  settings: AdminSetting[];
  canManage: boolean;
}> {
  const { data } = await api<{ data: { settings: AdminSetting[]; canManage: boolean } }>(
    "/admin/settings",
  );
  return data;
}

export async function updateAdminSettings(input: {
  changes: Record<string, unknown>;
  reason?: string;
  confirmPassword?: string;
}): Promise<{ changedKeys: string[]; settings: AdminSetting[] }> {
  const { data } = await api<{ data: { changedKeys: string[]; settings: AdminSetting[] } }>(
    "/admin/settings",
    { method: "PATCH", body: JSON.stringify(input) },
  );
  return data;
}

export type TestEmailStatus = {
  id: string;
  toEmail: string;
  status: "pending" | "sending" | "sent" | "failed" | "cancelled";
  attempts: number;
  lastError: string | null;
  createdAt: string;
  sentAt: string | null;
};

export async function sendTestEmail(): Promise<{ id: string; toEmail: string; driver: string }> {
  const { data } = await api<{ data: { id: string; toEmail: string; driver: string } }>(
    "/admin/settings/test-email",
    { method: "POST" },
  );
  return data;
}

export async function fetchTestEmailStatus(id: string): Promise<TestEmailStatus> {
  const { data } = await api<{ data: TestEmailStatus }>(`/admin/settings/test-email/${id}`);
  return data;
}

export async function fetchAdminSettingHistory(limit = 30, key?: string): Promise<AdminSettingChange[]> {
  const query = new URLSearchParams({ limit: String(limit), ...(key ? { key } : {}) });
  const { data } = await api<{ data: AdminSettingChange[] }>(`/admin/settings/history?${query}`);
  return data;
}
