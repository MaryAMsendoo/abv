import { CustomerDetailPage } from "@/components/admin/customers/CustomerDetailPage";

export default async function AdminCustomerDetailRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CustomerDetailPage customerId={id} />;
}
