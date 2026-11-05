import { AcceptStaffInvitationPage } from "@/components/auth/AcceptStaffInvitationPage";

export default async function StaffInvitationRoute({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  return <AcceptStaffInvitationPage token={token} />;
}
