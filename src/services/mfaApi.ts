import { api } from "@/lib/api";

export type MfaStatus = {
  enabled: boolean;
  enabledAt: string | null;
  recoveryCodesLeft: number;
  pinSet: boolean;
  pinSetAt: string | null;
  /** While locked after too many wrong tries; the authenticator still works. */
  pinLockedUntil: string | null;
};

export async function fetchMfaStatus(): Promise<MfaStatus> {
  const { data } = await api<{ data: MfaStatus }>("/auth/mfa");
  return data;
}

export async function beginMfaSetup(): Promise<{ secret: string; otpauthUrl: string; qrSvg: string }> {
  const { data } = await api<{ data: { secret: string; otpauthUrl: string; qrSvg: string } }>("/auth/mfa/setup", {
    method: "POST",
  });
  return data;
}

export async function confirmMfaSetup(code: string): Promise<string[]> {
  const { data } = await api<{ data: { recoveryCodes: string[] } }>("/auth/mfa/confirm", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  return data.recoveryCodes;
}

/** Proves a code now, so money and staff actions are allowed for 15 minutes. */
export async function verifyMfaCode(code: string): Promise<void> {
  await api("/auth/mfa/verify", { method: "POST", body: JSON.stringify({ code }) });
}

export async function disableMfa(password: string, code: string): Promise<void> {
  await api("/auth/mfa/disable", { method: "POST", body: JSON.stringify({ password, code }) });
}

export async function resetStaffMfa(staffId: string): Promise<void> {
  await api(`/admin/staff/${encodeURIComponent(staffId)}/mfa`, { method: "DELETE" });
}

/** Sets or changes the transaction PIN; needs a current authenticator code. */
/** Sets or changes the PIN: needs the password, and the app code when two-step login is on. */
export async function setTransactionPin(pin: string, password: string, code?: string): Promise<void> {
  await api("/auth/pin", { method: "POST", body: JSON.stringify(code ? { pin, password, code } : { pin, password }) });
}

/** Approves the next money or staff action with the PIN. */
export async function verifyTransactionPin(pin: string): Promise<void> {
  await api("/auth/pin/verify", { method: "POST", body: JSON.stringify({ pin }) });
}
