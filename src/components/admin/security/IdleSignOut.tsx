"use client";

// Signs staff out after 30 minutes without using the admin (the owner's
// choice, Dec 2026), with a one-minute "Still there?" warning. Activity in any
// admin tab counts for all of them. The server ends idle staff sessions too
// (STAFF_IDLE_MINUTES), so a closed tab or a phone left on the counter is
// covered as well.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";

const IDLE_MS = 30 * 60_000;
const WARN_MS = 60_000;
/** While someone is working without the page calling the server, remind the server they're here. */
const KEEP_ALIVE_MS = 4 * 60_000;
const STORAGE_KEY = "abv-admin-last-activity";

/**
 * Ends the session on the server, then opens the sign-in page with a full
 * page load (so the admin's own "not signed in" redirect can't replace it).
 */
async function signOutTo(destination: string) {
  await api("/auth/logout", { method: "POST" }).catch(() => undefined);
  window.location.replace(destination);
}

function readShared(): number {
  try {
    return Number(window.localStorage.getItem(STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function writeShared(at: number) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(at));
  } catch {
    // Private mode: this tab still tracks its own activity.
  }
}

export function IdleSignOut() {
  const { account } = useAuth();
  const pathname = usePathname();
  const lastActivity = useRef(Date.now());
  const lastPing = useRef(Date.now());
  const signingOut = useRef(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const markActive = useCallback(() => {
    const now = Date.now();
    // At most every few seconds, so scrolling doesn't write constantly.
    if (now - lastActivity.current < 5_000) return;
    lastActivity.current = now;
    writeShared(now);
  }, []);

  const stay = useCallback(() => {
    const now = Date.now();
    lastActivity.current = now;
    writeShared(now);
    lastPing.current = now;
    setSecondsLeft(null);
    void api("/auth/me").catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!account) return;
    const now = Date.now();
    lastActivity.current = Math.max(now, readShared());
    writeShared(lastActivity.current);
    const events = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    for (const name of events) window.addEventListener(name, markActive, { passive: true, capture: true });

    const tick = async () => {
      if (signingOut.current) return;
      const last = Math.max(lastActivity.current, readShared());
      const idle = Date.now() - last;
      if (idle >= IDLE_MS) {
        signingOut.current = true;
        setSecondsLeft(null);
        await signOutTo(`/login?idle=1&returnUrl=${encodeURIComponent(pathname || "/admin")}`);
        return;
      }
      setSecondsLeft(idle >= IDLE_MS - WARN_MS ? Math.ceil((IDLE_MS - idle) / 1000) : null);
      // Active since the last reminder: tell the server, so it doesn't end the session.
      if (last > lastPing.current && Date.now() - lastPing.current >= KEEP_ALIVE_MS) {
        lastPing.current = Date.now();
        void api("/auth/me").catch(() => undefined);
      }
    };
    const timer = window.setInterval(() => void tick(), 1_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      for (const name of events) window.removeEventListener(name, markActive, { capture: true });
    };
  }, [account, markActive, pathname]);

  if (secondsLeft === null) return null;
  return (
    <div aria-labelledby="idle-title" aria-modal="true" className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4" role="alertdialog">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-foreground" id="idle-title">
          Still there?
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          For safety you&apos;ll be signed out in <strong className="tabular-nums text-foreground">{secondsLeft}</strong> second
          {secondsLeft === 1 ? "" : "s"}, after 30 minutes without using the admin.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button autoFocus onClick={stay}>
            Stay signed in
          </Button>
          <Button
            onClick={() => {
              signingOut.current = true;
              setSecondsLeft(null);
              void signOutTo("/login");
            }}
            variant="outline"
          >
            Sign out now
          </Button>
        </div>
      </div>
    </div>
  );
}
