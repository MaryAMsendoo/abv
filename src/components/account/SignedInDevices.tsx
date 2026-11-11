"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  fetchSignedInDevices,
  signOutDevice,
  signOutOtherDevices,
  type SignedInDevice,
} from "@/services/sessionsApi";

import { useNoticeToast } from "@/components/ui/Toast";
function when(value: string): string {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60_000);
  if (minutes < 10) return "Active now";
  if (minutes < 60) return `Active ${minutes} minutes ago`;
  return `Active ${new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`;
}

/** Devices signed in to this account, with sign-out buttons. Used by customers and staff. */
export function SignedInDevices() {
  const [devices, setDevices] = useState<SignedInDevice[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useNoticeToast();

  const load = useCallback(async () => {
    try {
      setDevices(await fetchSignedInDevices());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your devices.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      setNotice(await action());
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const others = devices?.filter((device) => !device.current).length ?? 0;

  return (
    <section aria-labelledby="devices-title" className="grid gap-4 rounded-lg border border-border bg-white p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground" id="devices-title">Signed-in devices</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Phones and computers signed in to your account. If you see one you don&apos;t recognise, sign it out and
          change your password. We also email you when a new device signs in.
        </p>
      </div>

      {notice && <p className="rounded-md border border-success/30 bg-success/5 px-3 py-2 text-sm text-foreground" role="status">{notice}</p>}
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}

      {!devices ? (
        !error && <p className="text-sm text-muted" role="status">Loading devices...</p>
      ) : (
        <ul className="grid divide-y divide-border rounded-md border border-border">
          {devices.map((device) => (
            <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3" key={device.id}>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                  {device.device}
                  {device.current && <Badge tone="success">This device</Badge>}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {device.current ? "Active now" : when(device.lastActiveAt)} · Signed in{" "}
                  {new Date(device.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}
                </p>
              </div>
              {!device.current && (
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await signOutDevice(device.id);
                      return `${device.device} was signed out.`;
                    })
                  }
                  variant="outline"
                >
                  Sign out
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {others > 0 && (
        <div>
          <Button
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const count = await signOutOtherDevices();
                return `Signed out ${count} other device${count === 1 ? "" : "s"}. This device stays signed in.`;
              })
            }
            variant="outline"
          >
            Sign out all other devices
          </Button>
        </div>
      )}
    </section>
  );
}
