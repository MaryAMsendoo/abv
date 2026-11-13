import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { AdminGate } from "@/components/admin/ui/AdminGate";
import { StaffOnly } from "@/components/admin/ui/StaffOnly";
import { StepUpProvider } from "@/components/admin/security/StepUpProvider";
import { ConfirmProvider } from "@/components/admin/ui/ConfirmProvider";
import { checkStaffSession } from "@/lib/staff-session";

// Decided per request: the admin area is only ever sent to staff.
export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Customers and visitors never receive the admin header, menu or pages:
  // signed-out visitors go to sign in, customers go to the shop.
  const staff = await checkStaffSession();
  if (staff.kind === "signed_out") redirect("/login?returnUrl=/admin");
  if (staff.kind === "not_staff") redirect("/");

  return (
    // .admin-app switches the page to the admin font (globals.css).
    <StaffOnly>
      <div className="admin-app contents">
      <StepUpProvider>
        <ConfirmProvider>
          <AdminShell>
            <AdminGate>{children}</AdminGate>
          </AdminShell>
        </ConfirmProvider>
      </StepUpProvider>
      </div>
    </StaffOnly>
  );
}
