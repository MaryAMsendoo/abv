import { MessageDetailPage } from "@/components/admin/messages/MessageDetailPage";

export default async function AdminMessageRoute({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <MessageDetailPage id={id} />;
}
