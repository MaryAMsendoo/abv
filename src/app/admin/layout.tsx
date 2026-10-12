import { AdminShell } from "@/components/admin/layout/AdminShell";
import { AdminStateProvider } from "@/context/AdminState";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AdminStateProvider>
      <AdminShell>{children}</AdminShell>
    </AdminStateProvider>
  );
}
