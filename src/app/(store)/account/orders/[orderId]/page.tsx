import { OrderTrackingPage } from "@/components/storefront/account/OrderTrackingPage";

type OrderTrackingRouteProps = {
  params: Promise<{
    orderId: string;
  }>;
};

export default async function OrderTrackingRoute({
  params,
}: OrderTrackingRouteProps) {
  const { orderId } = await params;

  return <OrderTrackingPage orderId={orderId} />;
}
