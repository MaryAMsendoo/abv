import { CategoryReportDetail } from "@/components/admin/store/CategoryReportsPage";

export default async function AdminCategoryReportRoute({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <CategoryReportDetail categoryId={id} />;
}
