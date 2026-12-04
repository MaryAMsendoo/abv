// contactApi.ts — the shop's Contact page form and the admin inbox (backend migration 041).
import { api } from "@/lib/api";

export type ContactInput = {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  /** Hidden spam trap: always empty for people. */
  website?: string;
};

export async function sendContactMessage(input: ContactInput): Promise<void> {
  await api("/contact", { method: "POST", body: JSON.stringify(input) });
}

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  customerId: string | null;
  createdAt: string;
  read: null | { at: string; by: string };
};

export async function fetchContactMessages(input: { status: "unread" | "all"; q: string; page: number; limit: number }) {
  const query = new URLSearchParams({
    status: input.status,
    page: String(input.page),
    limit: String(input.limit),
    ...(input.q.trim() ? { q: input.q.trim() } : {}),
  });
  return (await api<{ data: { messages: ContactMessage[]; total: number; unread: number } }>(`/admin/contact-messages?${query}`)).data;
}

export async function fetchUnreadContactCount(): Promise<number> {
  return (await api<{ data: { unread: number } }>("/admin/contact-messages/unread-count")).data.unread;
}

export async function markContactMessage(id: string, read: boolean): Promise<void> {
  await api(`/admin/contact-messages/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ read }) });
}
