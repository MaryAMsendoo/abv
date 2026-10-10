import Link from "next/link";
import { Icon } from "@/components/shared/Icon";

type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  viewAllHref?: string;
  titleId?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  viewAllHref,
  titleId,
}: SectionHeadingProps) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 sm:mb-6">
      <div>
        <p className="flex items-center gap-2 text-sm font-medium text-brand-copper">
          <span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-brand-copper" />
          {eyebrow}
        </p>
        <h2
          className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          id={titleId}
        >
          {title}
        </h2>
      </div>
      {viewAllHref && (
        <Link
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground transition-colors hover:border-brand-copper hover:text-brand-copper"
          href={viewAllHref}
          prefetch={false}
        >
          View all
          <Icon className="size-4" name="arrow-right" />
        </Link>
      )}
    </div>
  );
}
