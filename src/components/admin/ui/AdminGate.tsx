"use client";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAdminState } from "@/context/AdminState";

function SkeletonBlock({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-md bg-border/60 ${className}`} />;
}

function LoadingState() {
  return (
    <div aria-busy className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <div className="grid gap-3">
        <SkeletonBlock className="h-3 w-32" />
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-full max-w-xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <SkeletonBlock className="h-28" key={index} />
        ))}
      </div>
      <SkeletonBlock className="h-[22rem] w-full" />
    </div>
  );
}

export function AdminGate({ children }: { children: React.ReactNode }) {
  const { status } = useAdminState();

  if (status === "loading") return <LoadingState />;

  if (status === "error") {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
        <EmptyState
          action={
            <Button onClick={() => window.location.reload()} variant="outline">
              Try again
            </Button>
          }
          description="The management records could not be loaded, so the pages below are unavailable. Reload to fetch them again."
          title="Store data unavailable"
        />
      </div>
    );
  }

  return <>{children}</>;
}
