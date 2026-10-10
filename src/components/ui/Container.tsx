import type { HTMLAttributes } from "react";

type ContainerProps = HTMLAttributes<HTMLDivElement> & {
  wide?: boolean;
};

export function Container({
  className,
  wide = false,
  ...props
}: ContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-4 sm:px-6 lg:px-8 ${
        wide ? "max-w-[var(--content-width-wide)]" : "max-w-[var(--content-width)]"
      } ${className ?? ""}`}
      {...props}
    />
  );
}
