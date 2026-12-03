import { Suspense } from "react";
import { LabelsPage } from "@/components/admin/store/LabelsPage";

export default function AdminLabelsRoute() {
  return (
    <Suspense>
      <LabelsPage />
    </Suspense>
  );
}
