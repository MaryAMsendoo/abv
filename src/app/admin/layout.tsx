import { AdminShell } from "@/components/admin/layout/AdminShell";
import { AdminGate } from "@/components/admin/ui/AdminGate";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AdminShell>
      <AdminGate>{children}</AdminGate>
    </AdminShell>
  );
}
