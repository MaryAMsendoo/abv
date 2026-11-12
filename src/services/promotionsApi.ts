import { api } from "@/lib/api";

export type Placement = "wide" | "tile" | "hero";

export type PublicPromotion = {
  id: string;
  placement: Placement;
  title: string;
  subtitle: string;
  eyebrow: string;
  buttonLabel: string;
  linkPath: string;
  imageUrl: string;
  couponCode: string | null;
};

export type StaffPromotion = PublicPromotion & {
  imageMediaId: string;
  couponId: string | null;
  startsAt: string;
  endsAt: string | null;
  isActive: boolean;
  sortOrder: number;
  live: boolean;
};

export type PromotionInput = {
  placement: Placement;
  title: string;
  subtitle: string;
  eyebrow: string;
  buttonLabel: string;
  linkPath: string;
  imageMediaId: string;
  couponId: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  sortOrder: number;
};

export type LivePromotions = { hero: PublicPromotion[]; wide: PublicPromotion | null; tiles: PublicPromotion[] };

/** What the homepage shows now. Empty when nothing is live. */
export async function fetchLivePromotions(): Promise<LivePromotions> {
  const { data } = await api<{ data: Partial<LivePromotions> }>("/promotions");
  return { hero: data.hero ?? [], wide: data.wide ?? null, tiles: data.tiles ?? [] };
}

export async function fetchPromotions(): Promise<StaffPromotion[]> {
  const { data } = await api<{ data: StaffPromotion[] }>("/admin/promotions");
  return data;
}

export async function uploadPromotionImage(file: File): Promise<{ id: string; url: string }> {
  const body = new FormData();
  body.append("image", file);
  const { image } = await api<{ image: { id: string; url: string } }>("/admin/uploads/promotion-image", {
    method: "POST",
    body,
  });
  return image;
}

export async function createPromotion(input: PromotionInput): Promise<void> {
  await api("/admin/promotions", { method: "POST", body: JSON.stringify(input) });
}

export async function updatePromotion(id: string, input: PromotionInput): Promise<void> {
  await api(`/admin/promotions/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(input) });
}

export async function deletePromotion(id: string): Promise<void> {
  await api(`/admin/promotions/${encodeURIComponent(id)}`, { method: "DELETE" });
}
