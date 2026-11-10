"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";

export type ConfirmOptions = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
};

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

/**
 * "Are you sure?" as a proper dialog instead of the browser's plain box.
 * `const confirm = useConfirm(); if (await confirm({...})) doIt();`
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((answer: boolean) => void) | null>(null);

  const confirm: Confirm = useCallback(
    (next) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setOptions(next);
      }),
    [],
  );

  function answer(value: boolean) {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        cancelLabel={options?.cancelLabel ?? "Cancel"}
        confirmLabel={options?.confirmLabel ?? "Confirm"}
        description={options?.description ?? ""}
        onCancel={() => answer(false)}
        onConfirm={() => answer(true)}
        open={options !== null}
        title={options?.title ?? ""}
      />
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): Confirm {
  const value = useContext(ConfirmContext);
  // Outside the provider, fall back to the browser's box.
  return value ?? ((options) => Promise.resolve(window.confirm(`${options.title}\n\n${options.description}`)));
}
