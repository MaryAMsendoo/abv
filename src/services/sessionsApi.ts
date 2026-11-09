import { api } from "@/lib/api";

export type SignedInDevice = {
  id: string;
  /** e.g. "Chrome on Windows" or "Unknown device". */
  device: string;
  createdAt: string;
  lastActiveAt: string;
  current: boolean;
};

export async function fetchSignedInDevices(): Promise<SignedInDevice[]> {
  const { data } = await api<{ data: SignedInDevice[] }>("/auth/sessions");
  return data;
}

export async function signOutDevice(sessionId: string): Promise<void> {
  await api(`/auth/sessions/${encodeURIComponent(sessionId)}`, { method: "DELETE" });
}

/** Signs out everywhere except this browser; returns how many devices. */
export async function signOutOtherDevices(): Promise<number> {
  const { data } = await api<{ data: { signedOut: number } }>("/auth/sessions/sign-out-others", { method: "POST" });
  return data.signedOut;
}
