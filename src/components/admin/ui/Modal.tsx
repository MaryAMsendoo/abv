"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";

const SIZES = {
  md: "max-w-md",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

// Strong ease-out for the centred dialog; the iOS drawer curve for the sheet.
const EASE = {
  center: "ease-[cubic-bezier(0.23,1,0.32,1)]",
  sheet: "ease-[cubic-bezier(0.32,0.72,0,1)]",
};

const EXIT_MS = 200;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  eyebrow?: string;
  size?: keyof typeof SIZES;
  variant?: "center" | "sheet";
  footer?: React.ReactNode;
  children: React.ReactNode;
};

// Only the topmost open dialog answers to Escape or Tab.
const dialogStack: HTMLElement[] = [];

// Counted so a nested dialog releasing its lock cannot re-lock the page
// after the dialog underneath it has already restored scrolling.
let scrollLocks = 0;

function acquireScrollLock() {
  if (scrollLocks === 0) {
    document.body.style.overflow = "hidden";
  }

  scrollLocks += 1;

  return () => {
    scrollLocks = Math.max(scrollLocks - 1, 0);

    if (scrollLocks === 0) {
      document.body.style.overflow = "";
    }
  };
}

/**
 * Stays mounted through the exit so the panel can animate out, and lets a
 * reopen retarget from the current value instead of restarting.
 */
function useDialogPresence(open: boolean) {
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }

    if (!mounted) return;

    const timer = setTimeout(() => setMounted(false), EXIT_MS);

    return () => clearTimeout(timer);
  }, [mounted, open]);

  useEffect(() => {
    if (!mounted) {
      setEntered(false);
      return;
    }

    const frame = requestAnimationFrame(() => setEntered(open));

    return () => cancelAnimationFrame(frame);
  }, [mounted, open]);

  return { entered, mounted };
}

function useDialogBehaviour(mounted: boolean, open: boolean, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusTo = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!mounted) return;

    const panel = panelRef.current;
    if (panel) dialogStack.push(panel);

    const releaseScrollLock = acquireScrollLock();
    restoreFocusTo.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const frame = requestAnimationFrame(() => {
      panel?.querySelector<HTMLElement>("[data-modal-autofocus], .modal-autofocus")?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (!open || !panel) return;
      if (dialogStack[dialogStack.length - 1] !== panel) return;

      if (event.key === "Escape") {
        closeRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);

      if (panel) {
        const position = dialogStack.indexOf(panel);
        if (position >= 0) dialogStack.splice(position, 1);
      }

      releaseScrollLock();
      restoreFocusTo.current?.focus();
    };
  }, [mounted, open]);

  return panelRef;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  eyebrow,
  size = "lg",
  variant = "center",
  footer,
  children,
}: ModalProps) {
  const { entered, mounted } = useDialogPresence(open);
  const panelRef = useDialogBehaviour(mounted, open, onClose);
  const titleId = useId();
  const descriptionId = useId();

  if (!mounted) return null;

  const isSheet = variant === "sheet";
  const shown = entered && open;

  const panelClasses = isSheet
    ? `h-full w-[min(34rem,100vw)] border-l border-border ${EASE.sheet} ${
        shown
          ? "translate-x-0 opacity-100 duration-[250ms]"
          : "translate-x-full opacity-0 duration-200"
      } motion-reduce:translate-x-0`
    : `w-full ${SIZES[size]} rounded-t-lg border border-border/60 sm:rounded-lg ${EASE.center} ${
        shown
          ? "translate-y-0 scale-100 opacity-100 delay-[40ms] duration-[250ms]"
          : "translate-y-6 scale-[0.96] opacity-0 duration-200"
      } motion-reduce:translate-y-0 motion-reduce:scale-100`;

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        isSheet ? "justify-end" : "items-end justify-center sm:items-center"
      }`}
    >
      <button
        aria-label="Close dialog"
        className={`absolute inset-0 bg-[#171719]/60 backdrop-blur-[3px] transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          shown ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
        type="button"
      />
      <div
        aria-describedby={description ? descriptionId : undefined}
        aria-labelledby={titleId}
        aria-modal="true"
        className={`relative z-10 flex max-h-full flex-col overflow-hidden bg-white shadow-[0_24px_60px_-12px_rgb(23_23_25/0.28),0_2px_8px_rgb(23_23_25/0.08)] transition-[translate,scale,opacity] motion-reduce:transition-[opacity] ${panelClasses}`}
        ref={panelRef}
        role="dialog"
      >
        <span
          aria-hidden
          className={`h-px shrink-0 bg-gradient-to-r from-transparent via-brand-copper to-transparent transition-opacity duration-200 ${
            shown ? "opacity-70" : "opacity-0"
          }`}
        />
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            {eyebrow && (
              <p className="mb-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-brand-copper">
                {eyebrow}
              </p>
            )}
            <h2
              className="truncate text-lg font-semibold tracking-tight text-foreground"
              id={titleId}
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm leading-6 text-muted" id={descriptionId}>
                {description}
              </p>
            )}
          </div>
          <button
            aria-label="Close"
            className="-mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-transparent text-muted transition-[background-color,color,border-color,scale] duration-150 hover:border-border hover:bg-surface hover:text-foreground focus-visible:border-brand-copper active:scale-95 motion-reduce:transition-[background-color,color,border-color] motion-reduce:active:scale-100"
            onClick={onClose}
            type="button"
          >
            <Icon className="size-4" name="close" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>

        {footer && (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-border bg-surface-subtle px-5 py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
