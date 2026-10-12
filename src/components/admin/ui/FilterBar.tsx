import { Icon } from "@/components/shared/Icon";
import type { ReactNode } from "react";

type FilterBarProps = {
  searchValue: string;
  searchId: string;
  searchLabel: string;
  searchPlaceholder?: string;
  onSearchChange: (value: string) => void;
  children?: ReactNode;
  resultLabel?: string;
};

export function FilterBar({
  searchValue,
  searchId,
  searchLabel,
  searchPlaceholder = "Search",
  onSearchChange,
  children,
  resultLabel,
}: FilterBarProps) {
  return (
    <div className="rounded-lg border border-border bg-white p-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div className="relative flex-1">
          <label
            className="text-sm font-medium text-foreground"
            htmlFor={searchId}
          >
            {searchLabel}
          </label>
          <span className="pointer-events-none absolute bottom-2.5 left-3 text-muted">
            <Icon className="size-4" name="search" />
          </span>
          <input
            aria-label={searchLabel}
            className="mt-1.5 min-h-11 w-full rounded-md border border-border bg-surface pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted/70 focus:border-brand-copper focus:bg-white"
            id={searchId}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            type="search"
            value={searchValue}
          />
        </div>
        {children && (
          <div className="grid gap-4 sm:grid-cols-2 lg:w-auto lg:auto-cols-[12rem] lg:grid-flow-col">
            {children}
          </div>
        )}
      </div>
      {resultLabel && (
        <p className="mt-3 text-xs font-medium uppercase tracking-[0.1em] text-muted">
          {resultLabel}
        </p>
      )}
    </div>
  );
}
