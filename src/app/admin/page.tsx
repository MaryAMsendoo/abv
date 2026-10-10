import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";

export default function AdminShellPlaceholder() {
  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store administration"
        title="Dashboard shell"
        description="The responsive admin navigation and content layout are ready for the management views in a later stage."
      />
      <EmptyState
        title="Admin overview comes next"
        description="Dashboard statistics and management data are intentionally not part of this layout stage."
      />
    </div>
  );
}
