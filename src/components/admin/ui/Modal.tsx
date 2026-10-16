"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";

const SIZES = {
  md: "max-w-md",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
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

function useDialogBehaviour(open: boolean, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusTo = useRef<HTMLElement | null>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }

    const panel = panelRef.current;
    if (panel) dialogStack.push(panel);

    const releaseScrollLock = acquireScrollLock();
    restoreFocusTo.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const frame = requestAnimationFrame(() => {
      setEntered(true);
      panel?.querySelector<HTMLElement>("[data-modal-autofocus], .modal-autofocus")?.focus();
    });

    function isTopmost() {
      return !panel || dialogStack[dialogStack.length - 1] === panel;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (!isTopmost()) return;

      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab" || !panel) return;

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
  }, [onClose, open]);

  return { entered, panelRef };
}

export function Modal({
  open,
  onClose,
  title,
  description,
  size = "lg",
  variant = "center",
  footer,
  children,
}: ModalProps) {
  const { entered, panelRef } = useDialogBehaviour(open, onClose);
  const titleId = useId();
  const descriptionId = useId();

  if (!open) return null;

  const isSheet = variant === "sheet";

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        isSheet ? "justify-end" : "items-end justify-center sm:items-center"
      }`}
    >
      <button
        aria-label="Close dialog"
        className={`absolute inset-0 bg-[#171719]/55 transition-opacity duration-200 ${
          entered ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
        type="button"
      />
      <div
        aria-describedby={description ? descriptionId : undefined}
        aria-labelledby={titleId}
        aria-modal="true"
        className={`relative z-10 flex max-h-full flex-col border-border bg-white shadow-[var(--shadow-popover)] transition-transform duration-300 ease-out ${
          isSheet
            ? `h-full w-[min(34rem,100vw)] border-l ${entered ? "translate-x-0" : "translate-x-full"}`
            : `w-full ${SIZES[size]} rounded-t-lg border sm:rounded-lg ${
                entered ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0 sm:translate-y-0"
              }`
        }`}
        ref={panelRef}
        role="dialog"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold tracking-tight text-foreground" id={titleId}>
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
            className="-mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-transparent text-muted hover:bg-surface hover:text-foreground focus-visible:border-brand-copper"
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
