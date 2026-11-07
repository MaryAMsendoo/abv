import { api } from "@/lib/api";

export type SettingInput = "text" | "email" | "tel" | "textarea" | "boolean";

export type AdminSetting = {
  key: string;
  group: "store" | "features" | string;
  label: string;
  description: string;
  input: SettingInput;
  value: unknown;
  defaultValue: unknown;
  isDefault: boolean;
  sensitive: boolean;
  public: boolean;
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

export async function fetchAdminSettingHistory(limit = 30): Promise<AdminSettingChange[]> {
  const { data } = await api<{ data: AdminSettingChange[] }>(
    `/admin/settings/history?limit=${limit}`,
  );
  return data;
}
