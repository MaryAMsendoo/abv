import { api } from "@/lib/api";

/** Sends a new verification link to the signed-in customer. */
export async function requestVerificationEmail(): Promise<"sent" | "already_verified"> {
  const { data } = await api<{ data: { status: "sent" | "already_verified" } }>(
    "/auth/email-verification",
    { method: "POST" },
  );
  return data.status;
}

export async function confirmEmailVerification(token: string): Promise<void> {
  await api("/auth/email-verification/confirm", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

/** Always resolves with the same message, whether or not the email has an account. */
export async function requestPasswordReset(email: string): Promise<string> {
  const { data } = await api<{ data: { message: string } }>("/auth/password/forgot", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  return data.message;
}

export async function resetPassword(token: string, password: string): Promise<void> {
  await api("/auth/password/reset", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

/**
 * Reads the one-time token from the link's "#token=..." part and removes it
 * from the address bar and history, so it isn't left behind on this device.
 */
export function takeTokenFromLink(): string {
  if (typeof window === "undefined") return "";
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const token = params.get("token") ?? "";
  if (window.location.hash) {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  return /^[0-9a-f]{64}$/.test(token) ? token : "";
}
