import { Badge } from "@/components/ui/Badge";
import type { StockLevel } from "@/data/admin/selectors";
import type {
  AdminOrderStatus,
  AdminPublishState,
} from "@/data/admin/types";

const orderTone: Record<AdminOrderStatus, "brand" | "success" | "danger"> = {
  processing: "brand",
  delivered: "success",
  cancelled: "danger",
};

const publishTone: Record<AdminPublishState, "neutral" | "success" | "warning"> = {
  published: "success",
  draft: "warning",
  archived: "neutral",
};

const stockTone: Record<StockLevel, "danger" | "warning" | "success"> = {
  out: "danger",
  low: "warning",
  healthy: "success",
};

const stockLabel: Record<StockLevel, string> = {
  out: "Out of stock",
  low: "Low stock",
  healthy: "In stock",
};

export function OrderStatusBadge({ status }: { status: AdminOrderStatus }) {
  return <Badge tone={orderTone[status]}>{status}</Badge>;
}

export function PublishStateBadge({ state }: { state: AdminPublishState }) {
  return <Badge tone={publishTone[state]}>{state}</Badge>;
}

export function StockLevelBadge({ level }: { level: StockLevel }) {
  return <Badge tone={stockTone[level]}>{stockLabel[level]}</Badge>;
}

export function PaymentStatusBadge() {
  return <Badge tone="neutral">Not processed</Badge>;
}
