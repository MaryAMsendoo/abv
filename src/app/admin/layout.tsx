import { AdminShell } from "@/components/admin/layout/AdminShell";
import { AdminGate } from "@/components/admin/ui/AdminGate";
import { AdminStateProvider } from "@/context/AdminState";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AdminStateProvider>
      <AdminShell>
        <AdminGate>{children}</AdminGate>
      </AdminShell>
    </AdminStateProvider>
  );
}
