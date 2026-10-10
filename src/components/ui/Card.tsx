import type { HTMLAttributes } from "react";

type CardProps = HTMLAttributes<HTMLElement> & {
  padded?: boolean;
};

export function Card({
  className,
  padded = true,
  ...props
}: CardProps) {
  return (
    <section
      className={`rounded-lg border border-border bg-white shadow-[var(--shadow-card)] ${
        padded ? "p-5 sm:p-6" : ""
      } ${className ?? ""}`}
      {...props}
    />
  );
}
