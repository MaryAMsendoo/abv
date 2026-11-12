import { api } from "@/lib/api";

export type MessageKind = "marketing" | "service";

export type Audience =
  | { type: "all" }
  | { type: "one"; userId: string }
  | { type: "top_spenders"; limit: 10 | 50 | 100 }
  | { type: "top_orders"; limit: 10 | 50 | 100 }
  | { type: "recent_buyers"; days: 30 | 60 | 90 }
  | { type: "inactive"; days: 90 | 180 | 365 }
  | { type: "category_buyers"; categoryId: string }
  | { type: "waiting_stock" };

export type MessageDraft = {
  kind: MessageKind;
  subject: string;
  body: string;
  buttonLabel?: string;
  buttonPath?: string;
  audience: Audience;
};

export type AudiencePreview = {
  label: string;
  count: number;
  sample: Array<{ name: string; email: string }>;
  dailyLimit: number;
  leftToday: number;
  waitingAhead: number;
  /** Days until everyone has it (1 = today). */
  days: number;
  note: string | null;
};

export type MessageCounts = { waiting: number; sending: number; delivered: number; failed: number; skipped: number };

export type MessageSummary = {
  id: string;
  kind: MessageKind;
  subject: string;
  audienceLabel: string;
  status: "sending" | "sent" | "cancelled";
  recipientCount: number;
  createdAt: string;
  completedAt: string | null;
  createdByName: string | null;
  counts: MessageCounts;
};

export type MessageDetail = MessageSummary & {
  body: string;
  buttonLabel: string | null;
  buttonPath: string | null;
  recipients: Array<{
    name: string;
    email: string;
    status: "waiting" | "sending" | "delivered" | "failed" | "skipped";
    sentAt: string | null;
  }>;
};

export async function previewMessageAudience(kind: MessageKind, audience: Audience): Promise<AudiencePreview> {
  const { data } = await api<{ data: AudiencePreview }>("/admin/messages/preview", {
    method: "POST",
    body: JSON.stringify({ kind, audience }),
  });
  return data;
}

export async function sendTestMessage(draft: MessageDraft): Promise<string> {
  const { data } = await api<{ data: { sentTo: string } }>("/admin/messages/test", {
    method: "POST",
    body: JSON.stringify(draft),
  });
  return data.sentTo;
}

export async function sendMessage(draft: MessageDraft): Promise<{ id: string; recipientCount: number }> {
  const { data } = await api<{ data: { id: string; recipientCount: number } }>("/admin/messages", {
    method: "POST",
    body: JSON.stringify(draft),
  });
  return data;
}

export async function fetchMessages(): Promise<{ messages: MessageSummary[]; dailyLimit: number; leftToday: number }> {
  const { data } = await api<{ data: { messages: MessageSummary[]; dailyLimit: number; leftToday: number } }>(
    "/admin/messages",
  );
  return data;
}

export async function fetchMessage(id: string): Promise<MessageDetail> {
  const { data } = await api<{ data: MessageDetail }>(`/admin/messages/${id}`);
  return data;
}

export async function cancelMessage(id: string): Promise<void> {
  await api(`/admin/messages/${id}/cancel`, { method: "POST" });
}

// ─── The customer's side ────────────────────────────────────────────────

export type EmailPreferences = { marketingOptIn: boolean; asked: boolean };

export async function fetchEmailPreferences(): Promise<EmailPreferences> {
  const { data } = await api<{ data: EmailPreferences }>("/account/email-preferences");
  return data;
}

export async function setMarketingEmails(marketingOptIn: boolean): Promise<EmailPreferences> {
  const { data } = await api<{ data: EmailPreferences }>("/account/email-preferences", {
    method: "PUT",
    body: JSON.stringify({ marketingOptIn }),
  });
  return data;
}

export async function dismissMarketingInvite(): Promise<void> {
  await api("/account/email-preferences/dismiss", { method: "POST" });
}

export async function unsubscribe(token: string): Promise<void> {
  await api("/email/unsubscribe", { method: "POST", body: JSON.stringify({ token }) });
}
