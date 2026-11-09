import { BankTransferDetailPage } from "@/components/admin/payments/BankTransferDetailPage";

export default async function AdminBankTransferRoute({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <BankTransferDetailPage transferId={id} />;
}
