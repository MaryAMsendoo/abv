import type { HTMLAttributes } from "react";

type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
};

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface text-foreground",
  brand: "bg-[#b85c28]/10 text-brand-copper",
  success: "bg-[#328445]/10 text-success",
  warning: "bg-[#d6b45b]/20 text-[#70581c]",
  danger: "bg-[#c80808]/10 text-danger",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${toneClasses[tone]} ${className ?? ""}`}
      {...props}
    />
  );
}
