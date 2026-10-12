import { SAMPLE_DELIVERY_FEE } from "@/lib/order-pricing";
import { products } from "@/data/products";
import { sampleAdminCustomers } from "@/data/admin/customers";
import type {
  AdminDeliveryAddress,
  AdminOrderLine,
  AdminOrderRecord,
  AdminOrderStatus,
  AdminPaymentMethod,
} from "@/data/admin/types";

type OrderSeedLine = {
  productId: string;
  quantity: number;
  variants?: Record<string, string>;
};

type OrderSeed = {
  id: string;
  orderNumber: string;
  createdAt: string;
  customerId: string;
  delivery: AdminDeliveryAddress;
  lines: OrderSeedLine[];
  status: AdminOrderStatus;
  paymentMethod: AdminPaymentMethod;
};

function resolveLine(line: OrderSeedLine): AdminOrderLine {
  const product = products.find((entry) => entry.id === line.productId);

  if (!product) {
    throw new Error(`Admin order seed references unknown product "${line.productId}".`);
  }

  return {
    productId: product.id,
    name: product.name,
    image: product.image,
    unitPrice: product.price,
    quantity: line.quantity,
    variants: line.variants ?? {},
  };
}

function buildOrder(seed: OrderSeed): AdminOrderRecord {
  const lines = seed.lines.map(resolveLine);
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const customer = sampleAdminCustomers.find((entry) => entry.id === seed.customerId);

  if (!customer) {
    throw new Error(`Admin order seed references unknown customer "${seed.customerId}".`);
  }

  return {
    id: seed.id,
    orderNumber: seed.orderNumber,
    createdAt: seed.createdAt,
    customerId: seed.customerId,
    customerName: customer.name,
    contactEmail: customer.email,
    lines,
    delivery: seed.delivery,
    subtotal,
    deliveryFee: SAMPLE_DELIVERY_FEE,
    total: subtotal + SAMPLE_DELIVERY_FEE,
    status: seed.status,
    paymentMethod: seed.paymentMethod,
    paymentStatus: "not-processed",
  };
}

const orderSeeds: OrderSeed[] = [
  {
    id: "ord-1001",
    orderNumber: "ABV-1001",
    createdAt: "2026-09-08T09:24:00.000Z",
    customerId: "cus-01",
    delivery: {
      fullName: "Amara Okafor",
      street: "12 Buruku Road",
      city: "Makurdi",
      state: "Benue",
      phone: "+234 800 000 0101",
    },
    lines: [
      { productId: "satin-jacket", quantity: 1, variants: { Colour: "Forest green", Size: "M" } },
      { productId: "classic-sunglasses", quantity: 1 },
    ],
    status: "delivered",
    paymentMethod: "card",
  },
  {
    id: "ord-1002",
    orderNumber: "ABV-1002",
    createdAt: "2026-09-12T16:10:00.000Z",
    customerId: "cus-02",
    delivery: {
      fullName: "Ibrahim Musa",
      street: "8 Gboko Township Road",
      city: "Gboko",
      state: "Benue",
      phone: "+234 800 000 0102",
    },
    lines: [{ productId: "blue-running-shoe", quantity: 1, variants: { Size: "L" } }],
    status: "delivered",
    paymentMethod: "cash-on-delivery",
  },
  {
    id: "ord-1003",
    orderNumber: "ABV-1003",
    createdAt: "2026-09-17T11:02:00.000Z",
    customerId: "cus-03",
    delivery: {
      fullName: "Chidinma Eze",
      street: "24 Independence Layout",
      city: "Enugu",
      state: "Enugu",
      phone: "+234 800 000 0103",
    },
    lines: [
      { productId: "designer-duffle-bag", quantity: 1 },
      { productId: "satin-jacket", quantity: 1, variants: { Colour: "Charcoal", Size: "S" } },
    ],
    status: "delivered",
    paymentMethod: "card",
  },
  {
    id: "ord-1004",
    orderNumber: "ABV-1004",
    createdAt: "2026-09-21T13:45:00.000Z",
    customerId: "cus-04",
    delivery: {
      fullName: "Grace Terfa",
      street: "3 Highlevel Road",
      city: "Makurdi",
      state: "Benue",
      phone: "+234 800 000 0104",
    },
    lines: [{ productId: "classic-sunglasses", quantity: 2 }],
    status: "cancelled",
    paymentMethod: "cash-on-delivery",
  },
  {
    id: "ord-1005",
    orderNumber: "ABV-1005",
    createdAt: "2026-09-25T10:18:00.000Z",
    customerId: "cus-01",
    delivery: {
      fullName: "Amara Okafor",
      street: "12 Buruku Road",
      city: "Makurdi",
      state: "Benue",
      phone: "+234 800 000 0101",
    },
    lines: [{ productId: "blue-running-shoe", quantity: 1, variants: { Size: "M" } }],
    status: "delivered",
    paymentMethod: "card",
  },
  {
    id: "ord-1006",
    orderNumber: "ABV-1006",
    createdAt: "2026-09-29T15:37:00.000Z",
    customerId: "cus-05",
    delivery: {
      fullName: "Emeka Nwosu",
      street: "17 Wuse Zone 2",
      city: "Abuja",
      state: "FCT",
      phone: "+234 800 000 0105",
    },
    lines: [
      { productId: "satin-jacket", quantity: 2, variants: { Colour: "Red", Size: "XL" } },
      { productId: "designer-duffle-bag", quantity: 1 },
    ],
    status: "delivered",
    paymentMethod: "card",
  },
  {
    id: "ord-1007",
    orderNumber: "ABV-1007",
    createdAt: "2026-10-02T08:55:00.000Z",
    customerId: "cus-06",
    delivery: {
      fullName: "Halima Sani",
      street: "40 Ahmadu Bello Way",
      city: "Kaduna",
      state: "Kaduna",
      phone: "+234 800 000 0106",
    },
    lines: [{ productId: "classic-sunglasses", quantity: 1 }],
    status: "delivered",
    paymentMethod: "cash-on-delivery",
  },
  {
    id: "ord-1008",
    orderNumber: "ABV-1008",
    createdAt: "2026-10-04T12:20:00.000Z",
    customerId: "cus-02",
    delivery: {
      fullName: "Ibrahim Musa",
      street: "8 Gboko Township Road",
      city: "Gboko",
      state: "Benue",
      phone: "+234 800 000 0102",
    },
    lines: [{ productId: "blue-running-shoe", quantity: 2, variants: { Size: "L" } }],
    status: "cancelled",
    paymentMethod: "cash-on-delivery",
  },
  {
    id: "ord-1009",
    orderNumber: "ABV-1009",
    createdAt: "2026-10-06T14:08:00.000Z",
    customerId: "cus-07",
    delivery: {
      fullName: "Tera Aondo",
      street: "55 Va Road",
      city: "Makurdi",
      state: "Benue",
      phone: "+234 800 000 0107",
    },
    lines: [
      { productId: "designer-duffle-bag", quantity: 1 },
      { productId: "classic-sunglasses", quantity: 1 },
    ],
    status: "processing",
    paymentMethod: "card",
  },
  {
    id: "ord-1010",
    orderNumber: "ABV-1010",
    createdAt: "2026-10-08T09:31:00.000Z",
    customerId: "cus-04",
    delivery: {
      fullName: "Grace Terfa",
      street: "3 Highlevel Road",
      city: "Makurdi",
      state: "Benue",
      phone: "+234 800 000 0104",
    },
    lines: [{ productId: "satin-jacket", quantity: 1, variants: { Colour: "Forest green", Size: "L" } }],
    status: "processing",
    paymentMethod: "cash-on-delivery",
  },
  {
    id: "ord-1011",
    orderNumber: "ABV-1011",
    createdAt: "2026-10-09T17:44:00.000Z",
    customerId: "cus-05",
    delivery: {
      fullName: "Emeka Nwosu",
      street: "17 Wuse Zone 2",
      city: "Abuja",
      state: "FCT",
      phone: "+234 800 000 0105",
    },
    lines: [{ productId: "blue-running-shoe", quantity: 1, variants: { Size: "XL" } }],
    status: "processing",
    paymentMethod: "card",
  },
  {
    id: "ord-1012",
    orderNumber: "ABV-1012",
    createdAt: "2026-10-10T11:15:00.000Z",
    customerId: "cus-08",
    delivery: {
      fullName: "Joy Obi",
      street: "9 Adeola Odeku Street",
      city: "Lagos",
      state: "Lagos",
      phone: "+234 800 000 0108",
    },
    lines: [
      { productId: "designer-duffle-bag", quantity: 2 },
      { productId: "satin-jacket", quantity: 1, variants: { Colour: "Charcoal", Size: "M" } },
    ],
    status: "processing",
    paymentMethod: "card",
  },
  {
    id: "ord-1013",
    orderNumber: "ABV-1013",
    createdAt: "2026-10-11T08:02:00.000Z",
    customerId: "cus-03",
    delivery: {
      fullName: "Chidinma Eze",
      street: "24 Independence Layout",
      city: "Enugu",
      state: "Enugu",
      phone: "+234 800 000 0103",
    },
    lines: [{ productId: "classic-sunglasses", quantity: 3 }],
    status: "processing",
    paymentMethod: "cash-on-delivery",
  },
  {
    id: "ord-1014",
    orderNumber: "ABV-1014",
    createdAt: "2026-10-11T19:36:00.000Z",
    customerId: "cus-01",
    delivery: {
      fullName: "Amara Okafor",
      street: "12 Buruku Road",
      city: "Makurdi",
      state: "Benue",
      phone: "+234 800 000 0101",
    },
    lines: [{ productId: "blue-running-shoe", quantity: 1, variants: { Size: "M" } }],
    status: "processing",
    paymentMethod: "card",
  },
];

export const initialAdminOrders: AdminOrderRecord[] = orderSeeds
  .map(buildOrder)
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
