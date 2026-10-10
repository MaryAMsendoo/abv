import { OrderConfirmation } from "@/components/storefront/checkout/OrderConfirmation";

type OrderConfirmationPageProps = {
  params: Promise<{
    orderId: string;
  }>;
};

export default async function OrderConfirmationPage({
  params,
}: OrderConfirmationPageProps) {
  const { orderId } = await params;

  return <OrderConfirmation orderId={orderId} />;
}
