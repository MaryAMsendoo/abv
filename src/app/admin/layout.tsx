import { AdminShell } from "@/components/admin/layout/AdminShell";
import { AdminGate } from "@/components/admin/ui/AdminGate";
import { StepUpProvider } from "@/components/admin/security/StepUpProvider";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <StepUpProvider>
      <AdminShell>
        <AdminGate>{children}</AdminGate>
      </AdminShell>
    </StepUpProvider>
  );
}
