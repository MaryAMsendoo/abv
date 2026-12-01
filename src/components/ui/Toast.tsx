"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/shared/Icon";

export type ToastTone = "success" | "error" | "warning" | "info";
type ToastOptions = {
  tone?: ToastTone;
  /** Bold first line; defaults to the tone's name ("Error", "Success"…). */
  title?: string;
  action?: { label: string; href: string };
};
type Toast = { id: number; message: string; tone: ToastTone; title: string; action?: ToastOptions["action"]; duration: number };

const SHOW_MS = 4500;
const MAX_TOASTS = 3;

const ToastContext = createContext<((message: string, options?: ToastOptions) => void) | null>(null);

// Words that mean something went wrong, for messages passed without a tone.
const ERROR_WORDS = /\b(couldn't|could not|didn't|did not|can't|cannot|isn't|failed|error|sold out|not available|try again|invalid|refused|unreachable)\b/i;

/** Guesses a tone from the wording when the caller didn't say. */
export function toneFor(message: string): ToastTone {
  return ERROR_WORDS.test(message) ? "error" : "success";
}

/** Colours per tone: tinted card, accent for the icon, title and timer bar. */
const TONES: Record<ToastTone, { title: string; card: string; accent: string; bar: string }> = {
  error: { title: "Error", card: "border-red-200 bg-red-50", accent: "text-red-700", bar: "bg-red-400" },
  warning: { title: "Warning", card: "border-amber-200 bg-amber-50", accent: "text-amber-700", bar: "bg-amber-400" },
  info: { title: "Info", card: "border-blue-200 bg-blue-50", accent: "text-blue-700", bar: "bg-blue-400" },
  success: { title: "Success", card: "border-green-200 bg-green-50", accent: "text-green-700", bar: "bg-green-500" },
};

function ToneIcon({ tone }: { tone: ToastTone }) {
  const common = {
    "aria-hidden": true,
    className: "size-7 shrink-0",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 2,
    viewBox: "0 0 24 24",
  };
  switch (tone) {
    case "error":
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case "warning":
      return (
        <svg {...common}>
          <path d="M12 3.5 2.5 20h19L12 3.5Z" />
          <path d="M12 10v4.5M12 17.5h.01" />
        </svg>
      );
    case "info":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5.5M12 7.5h.01" />
        </svg>
      );
    case "success":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12.5 2.8 2.8L16.5 9.5" />
        </svg>
      );
  }
}

/** One toast: closes itself when its time runs out; hovering pauses the clock. */
function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(toast.duration);
  const startedAt = useRef(0);
  const style = TONES[toast.tone];

  useEffect(() => {
    if (paused) return;
    startedAt.current = Date.now();
    const timer = window.setTimeout(() => onDismiss(toast.id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, onDismiss, toast.id]);

  return (
    <div
      className={`pointer-events-auto relative w-full max-w-[22rem] overflow-hidden rounded-xl border shadow-xl shadow-black/10 motion-safe:animate-[abv-toast-in_250ms_cubic-bezier(0.23,1,0.32,1)] ${style.card}`}
      onBlur={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role={toast.tone === "error" ? "alert" : undefined}
    >
      {/* The logo's monogram, faded into the background. Inverted and
          multiplied so its dark round badge disappears into the card and
          only the letters show. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        aria-hidden
        className="pointer-events-none absolute -right-5 top-1/2 size-32 -translate-y-1/2 select-none opacity-[0.14] mix-blend-multiply grayscale invert"
        src="/assets/logo-symbol.png"
      />

      <div className="relative flex min-h-24 items-start gap-3.5 pb-6 pl-5 pr-3 pt-5">
        <span className={`mt-0.5 ${style.accent}`}>
          <ToneIcon tone={toast.tone} />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`text-lg font-semibold leading-7 ${style.accent}`}>{toast.title}</p>
          <p className="mt-1 break-words text-[0.9375rem] leading-6 text-foreground/80">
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
        </div>
        <button
          aria-label="Dismiss"
          className="grid size-8 shrink-0 place-items-center rounded-full text-foreground/50 transition-colors hover:bg-black/5 hover:text-foreground"
          onClick={() => onDismiss(toast.id)}
          type="button"
        >
          <Icon className="size-4" name="close" />
        </button>
      </div>

      {/* Time left before it closes; stops while hovered. */}
      <div
        aria-hidden
        className={`absolute bottom-0 left-0 h-1 w-full origin-left motion-reduce:hidden ${style.bar}`}
        style={{
          animation: `abv-toast-timer ${toast.duration}ms linear forwards`,
          animationPlayState: paused ? "paused" : "running",
        }}
      />
    </div>
  );
}

/**
 * Messages that pop up in a corner and close by themselves ("Saved", "Added
 * to your cart"), shared by the shop and the admin. Screen readers hear them;
 * errors are announced straight away.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback((message: string, options: ToastOptions = {}) => {
    if (!message.trim()) return;
    const id = nextId.current++;
    const tone = options.tone ?? toneFor(message);
    setToasts((current) =>
      [...current.filter((toast) => toast.message !== message), {
        id,
        message,
        tone,
        title: options.title ?? TONES[tone].title,
        action: options.action,
        duration: options.action ? SHOW_MS + 2000 : SHOW_MS,
      }].slice(-MAX_TOASTS),
    );
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-3 px-3 sm:inset-x-auto sm:right-5 sm:top-5 sm:w-[22rem] sm:items-end sm:px-0"
        role="status"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} onDismiss={dismiss} toast={toast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Shows a toast: toast("Saved"), toast("Low stock", { tone: "warning" }), or
 * toast("Added", { action: { label: "View cart", href: "/cart" } }).
 */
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
