"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/shared/Icon";

export type ToastTone = "success" | "error" | "info";
type ToastOptions = { tone?: ToastTone; action?: { label: string; href: string } };
type Toast = { id: number; message: string; tone: ToastTone; action?: ToastOptions["action"] };

const SHOW_MS = 4500;
const MAX_TOASTS = 3;

const ToastContext = createContext<((message: string, options?: ToastOptions) => void) | null>(null);

// Words that mean something went wrong, for messages passed without a tone.
const ERROR_WORDS = /\b(couldn't|could not|didn't|did not|can't|cannot|isn't|failed|error|sold out|not available|try again|invalid|refused)\b/i;

/** Guesses a tone from the wording when the caller didn't say. */
export function toneFor(message: string): ToastTone {
  return ERROR_WORDS.test(message) ? "error" : "success";
}

/**
 * Short messages that pop up in a corner and fade away ("Saved", "Added to
 * your cart"), shared by the shop and the admin. Screen readers hear them.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (message: string, options: ToastOptions = {}) => {
      if (!message.trim()) return;
      const id = nextId.current++;
      setToasts((current) =>
        [...current.filter((toast) => toast.message !== message), {
          id,
          message,
          tone: options.tone ?? toneFor(message),
          action: options.action,
        }].slice(-MAX_TOASTS),
      );
      window.setTimeout(() => dismiss(id), options.action ? SHOW_MS + 2000 : SHOW_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3 sm:inset-x-auto sm:right-4 sm:top-4 sm:items-end"
        role="status"
      >
        {toasts.map((toast) => (
          <div
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-white p-3.5 pr-2 text-sm shadow-lg shadow-black/10 motion-safe:animate-[abv-toast-in_250ms_cubic-bezier(0.23,1,0.32,1)] ${
              toast.tone === "error" ? "border-danger/30" : toast.tone === "success" ? "border-success/30" : "border-border"
            }`}
            key={toast.id}
          >
            <span
              className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-white ${
                toast.tone === "error" ? "bg-danger" : toast.tone === "success" ? "bg-success" : "bg-foreground"
              }`}
            >
              <Icon className="size-3" name={toast.tone === "error" ? "close" : "check"} />
            </span>
            <p className="min-w-0 flex-1 leading-5 text-foreground">
              {toast.message}
              {toast.action && (
                <>
                  {" "}
                  <Link className="font-semibold text-brand-copper underline-offset-4 hover:underline" href={toast.action.href}>
                    {toast.action.label}
                  </Link>
                </>
              )}
            </p>
            <button
              aria-label="Dismiss"
              className="grid size-6 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-foreground"
              onClick={() => dismiss(toast.id)}
              type="button"
            >
              <Icon className="size-3.5" name="close" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Shows a toast: toast("Saved"), or toast("Added", { action: { label: "View cart", href: "/cart" } }). */
export function useToast() {
  const show = useContext(ToastContext);
  return useMemo(() => show ?? (() => {}), [show]);
}

/**
 * A drop-in for `useState("")` notice messages: setting a message shows it
 * as a toast instead of on the page, so `notice` itself stays empty.
 */
export function useNoticeToast(): [string, (message: string) => void] {
  const toast = useToast();
  const latest = useRef(toast);
  useEffect(() => {
    latest.current = toast;
  }, [toast]);
  const setNotice = useCallback((message: string) => {
    if (message) latest.current(message);
  }, []);
  return ["", setNotice];
}
