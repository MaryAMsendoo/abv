type SettingSwitchProps = {
  checked: boolean;
  description: string;
  disabled?: boolean;
  id: string;
  label: string;
  onCheckedChange: (next: boolean) => void;
};

export function SettingSwitch({
  checked,
  description,
  disabled = false,
  id,
  label,
  onCheckedChange,
}: SettingSwitchProps) {
  const descriptionId = `${id}-description`;
  const labelId = `${id}-label`;

  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-border bg-surface-subtle px-4 py-3">
      <div className="min-w-0">
        <span className="block text-sm font-semibold text-foreground" id={labelId}>
          {label}
        </span>
        <p className="mt-1 text-xs leading-5 text-muted" id={descriptionId}>
          {description}
        </p>
      </div>
      <button
        aria-checked={checked}
        aria-describedby={descriptionId}
        aria-labelledby={labelId}
        disabled={disabled}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "border-transparent bg-foreground" : "border-border bg-white"
        }`}
        onClick={() => onCheckedChange(!checked)}
        role="switch"
        type="button"
      >
        <span
          aria-hidden
          className={`inline-block size-5 rounded-full bg-white shadow-[var(--shadow-card)] transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
        <span className="sr-only">{checked ? "On" : "Off"}</span>
      </button>
    </div>
  );
}
