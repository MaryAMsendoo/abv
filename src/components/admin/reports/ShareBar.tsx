export function ShareBar({ share, label }: { share: number; label: string }) {
  const clamped = Math.max(0, Math.min(share, 1));

  return (
    <div className="flex items-center justify-end gap-2">
      <span className="text-sm tabular-nums text-foreground">
        {Math.round(clamped * 100)}%
      </span>
      <span
        aria-hidden
        className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-surface sm:w-24"
      >
        <span
          className="block h-full rounded-full bg-brand-copper/80"
          style={{ width: `${clamped * 100}%` }}
        />
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
