import type { ReactNode } from "react";

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  trend?: ReactNode;
};

export function StatCard({ label, value, hint, trend }: StatCardProps) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-3 break-words text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
        {value}
      </p>
      {trend && <div className="mt-2">{trend}</div>}
      {hint && <p className="mt-2 text-xs leading-5 text-muted">{hint}</p>}
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
      {children}
    </div>
  );
}
