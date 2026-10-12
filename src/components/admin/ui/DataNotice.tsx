import { Icon } from "@/components/shared/Icon";

type DataNoticeProps = {
  tone?: "info" | "warning";
  children: React.ReactNode;
};

export function DataNotice({ tone = "info", children }: DataNoticeProps) {
  return (
    <p
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm leading-6 ${
        tone === "warning"
          ? "border-[#d6b45b]/50 bg-[#d6b45b]/10 text-[#70581c]"
          : "border-border bg-surface-subtle text-muted"
      }`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" name="shield" />
      <span>{children}</span>
    </p>
  );
}
