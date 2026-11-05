import { api } from "@/lib/api";

export type AdminDeliveryZone = {
  id: string;
  state: string;
  feeKobo: string;
  isActive: boolean;
};

export async function fetchAdminDeliveryZones(): Promise<AdminDeliveryZone[]> {
  const { data } = await api<{ data: AdminDeliveryZone[] }>("/admin/delivery/zones");
  return data;
}

export async function updateAdminDeliveryRate(
  zoneId: string,
  feeKobo: string,
): Promise<AdminDeliveryZone> {
  const { data } = await api<{ data: AdminDeliveryZone }>(
    `/admin/delivery/zones/${zoneId}`,
    {
      method: "PATCH",
      body: JSON.stringify({ feeKobo }),
    },
  );
  return data;
}
