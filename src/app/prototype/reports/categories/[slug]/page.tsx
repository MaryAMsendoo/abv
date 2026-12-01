import { CategoryDetail } from "@/components/prototype/CategoryReports";
import { CATEGORIES } from "@/components/prototype/data";

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ slug: category.slug }));
}

export default async function Page({ params }: PageProps<"/prototype/reports/categories/[slug]">) {
  const { slug } = await params;
  return <CategoryDetail slug={slug} />;
}
