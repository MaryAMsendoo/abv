"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { products } from "@/data/products";
import type {
  CheckoutDetails,
  MockOrder,
  OrderItem,
  OrderStatus,
} from "@/types/order";
import type { CartItem } from "@/types/cart";
import type { AddressDetails, CustomerAddress } from "@/types/address";
import { SAMPLE_DELIVERY_FEE } from "@/lib/order-pricing";

const STORAGE_KEY = "abv-storefront-state";

type StorefrontState = {
  cartItems: CartItem[];
  wishlistIds: string[];
  orders: MockOrder[];
  addresses: CustomerAddress[];
  isHydrated: boolean;
  addToCart: (
    productId: string,
    quantity: number,
    variants?: Record<string, string>,
  ) => void;
  setCartQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  toggleWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  createOrder: (details: CheckoutDetails) => MockOrder;
  findOrder: (orderId: string) => MockOrder | undefined;
  updateOrderStatus: (orderId: string, status: OrderStatus) => boolean;
  addAddress: (details: AddressDetails) => CustomerAddress;
  updateAddress: (addressId: string, details: AddressDetails) => boolean;
  removeAddress: (addressId: string) => boolean;
  setDefaultAddress: (addressId: string) => boolean;
};

const StorefrontStateContext = createContext<StorefrontState | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isVariants(value: unknown): value is Record<string, string> {
  return (
    isRecord(value) &&
    Object.values(value).every((variant) => typeof variant === "string")
  );
}

function hasCartItemShape(value: unknown, productIds: Set<string>) {
  return (
    isRecord(value) &&
    typeof value.key === "string" &&
    typeof value.productId === "string" &&
    productIds.has(value.productId) &&
    Number.isInteger(value.quantity) &&
    Number(value.quantity) > 0 &&
    isVariants(value.variants)
  );
}

function isCartItem(
  value: unknown,
  productIds: Set<string>,
): value is CartItem {
  return hasCartItemShape(value, productIds);
}

function isOrderItem(value: unknown, productIds: Set<string>): value is OrderItem {
  return (
    isRecord(value) &&
    hasCartItemShape(value, productIds) &&
    typeof value.name === "string" &&
    typeof value.slug === "string" &&
    typeof value.image === "string" &&
    typeof value.imageAlt === "string" &&
    typeof value.unitPrice === "number"
  );
}

function isMockOrder(value: unknown, productIds: Set<string>): value is MockOrder {
  if (!isRecord(value) || !Array.isArray(value.items)) {
    return false;
  }

  const customer = value.customer;
  const validCustomer =
    customer === undefined ||
    (isRecord(customer) &&
      typeof customer.fullName === "string" &&
      typeof customer.email === "string" &&
      typeof customer.phone === "string" &&
      typeof customer.streetAddress === "string" &&
      (customer.apartment === undefined ||
        typeof customer.apartment === "string") &&
      typeof customer.city === "string");

  return (
    typeof value.id === "string" &&
    typeof value.orderNumber === "string" &&
    typeof value.createdAt === "string" &&
    validCustomer &&
    (value.paymentMethod === "card" ||
      value.paymentMethod === "cash-on-delivery") &&
    value.items.every((item) => isOrderItem(item, productIds)) &&
    typeof value.subtotal === "number" &&
    typeof value.deliveryFee === "number" &&
    typeof value.total === "number" &&
    (value.status === "processing" ||
      value.status === "delivered" ||
      value.status === "cancelled") &&
    value.paymentStatus === "not-processed"
  );
}

function readSavedState(): {
  cartItems: CartItem[];
  wishlistIds: string[];
  orders: MockOrder[];
} {
  const savedValue = window.localStorage.getItem(STORAGE_KEY);

  if (!savedValue) {
    return { cartItems: [], wishlistIds: [], orders: [] };
  }

  const parsed: unknown = JSON.parse(savedValue);

  if (!isRecord(parsed)) {
    throw new Error("Saved storefront data must be an object.");
  }

  const cartItems = parsed.cartItems;
  const wishlistIds = parsed.wishlistIds;
  const orders = parsed.orders ?? [];
  const productIds = new Set(products.map((product) => product.id));

  if (
    !Array.isArray(cartItems) ||
    !Array.isArray(wishlistIds) ||
    !Array.isArray(orders) ||
    cartItems.some((item) => !isCartItem(item, productIds)) ||
    wishlistIds.some(
      (id) => typeof id !== "string" || !productIds.has(id),
    ) ||
    orders.some((order) => !isMockOrder(order, productIds))
  ) {
    throw new Error("Saved storefront data has an invalid structure.");
  }

  return {
    cartItems: cartItems.filter((item): item is CartItem =>
      isCartItem(item, productIds),
    ),
    wishlistIds: [...new Set(wishlistIds)],
    orders: orders.filter((order): order is MockOrder =>
      isMockOrder(order, productIds),
    ),
  };
}

export function StorefrontStateProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [orders, setOrders] = useState<MockOrder[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedState = readSavedState();
      setCartItems(savedState.cartItems);
      setWishlistIds(savedState.wishlistIds);
      setOrders(savedState.orders);
    } catch (error) {
      console.error("Unable to load saved ABV storefront data.", error);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    try {
      const safeOrders = orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        paymentMethod: order.paymentMethod,
        items: order.items,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        total: order.total,
        status: order.status,
        paymentStatus: order.paymentStatus,
      }));
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cartItems, wishlistIds, orders: safeOrders }),
      );
    } catch (error) {
      console.error("Unable to save ABV storefront data.", error);
    }
  }, [cartItems, isHydrated, orders, wishlistIds]);

  const addToCart = useCallback(
    (
      productId: string,
      quantity: number,
      variants: Record<string, string> = {},
    ) => {
      if (!products.some((product) => product.id === productId)) {
        throw new Error(`Cannot add unknown product "${productId}" to the cart.`);
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new Error("Cart quantity must be a positive whole number.");
      }

      const normalizedVariants = Object.fromEntries(
        Object.entries(variants).sort(([first], [second]) =>
          first.localeCompare(second),
        ),
      );
      const key = `${productId}:${JSON.stringify(
        Object.entries(normalizedVariants),
      )}`;

      setCartItems((current) => {
        const matchingItem = current.find((item) => item.key === key);

        if (matchingItem) {
          return current.map((item) =>
            item.key === key
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          );
        }

        return [
          ...current,
          { key, productId, quantity, variants: normalizedVariants },
        ];
      });
    },
    [],
  );

  const setCartQuantity = useCallback((key: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Cart quantity must be a positive whole number.");
    }

    setCartItems((current) =>
      current.map((item) => (item.key === key ? { ...item, quantity } : item)),
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCartItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    if (!products.some((product) => product.id === productId)) {
      throw new Error(`Cannot wishlist unknown product "${productId}".`);
    }

    setWishlistIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  }, []);

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlistIds((current) => current.filter((id) => id !== productId));
  }, []);

  const createOrder = useCallback(
    (details: CheckoutDetails) => {
      if (cartItems.length === 0) {
        throw new Error("Cannot create an order from an empty cart.");
      }

      const orderItems = cartItems.map((item): OrderItem => {
        const product = products.find((entry) => entry.id === item.productId);

        if (!product) {
          throw new Error(`Cannot create an order for unknown product "${item.productId}".`);
        }

        return {
          ...item,
          name: product.name,
          slug: product.slug,
          image: product.image,
          imageAlt: product.imageAlt,
          unitPrice: product.price,
        };
      });
      const subtotal = orderItems.reduce(
        (total, item) => total + item.unitPrice * item.quantity,
        0,
      );
      const id = `order-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      const order: MockOrder = {
        id,
        orderNumber: `ABV-${Date.now().toString(36).toUpperCase()}`,
        createdAt: new Date().toISOString(),
        customer: details,
        paymentMethod: details.paymentMethod,
        items: orderItems,
        subtotal,
        deliveryFee: SAMPLE_DELIVERY_FEE,
        total: subtotal + SAMPLE_DELIVERY_FEE,
        status: "processing",
        paymentStatus: "not-processed",
      };

      setOrders((current) => [order, ...current]);
      setCartItems([]);

      return order;
    },
    [cartItems],
  );

  const findOrder = useCallback(
    (orderId: string) => orders.find((order) => order.id === orderId),
    [orders],
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const order = orders.find((item) => item.id === orderId);

      if (!order || order.status !== "processing") {
        return false;
      }

      if (status !== "delivered" && status !== "cancelled") {
        throw new Error(`Unsupported order status transition to "${status}".`);
      }

      setOrders((current) =>
        current.map((item) =>
          item.id === orderId ? { ...item, status } : item,
        ),
      );
      return true;
    },
    [orders],
  );

  const addAddress = useCallback(
    (details: AddressDetails) => {
      const address: CustomerAddress = {
        ...details,
        id: `address-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 7)}`,
        isDefault: addresses.length === 0,
      };
      setAddresses((current) => [
        ...current.map((item) =>
          address.isDefault ? { ...item, isDefault: false } : item,
        ),
        address,
      ]);
      return address;
    },
    [addresses.length],
  );

  const updateAddress = useCallback(
    (addressId: string, details: AddressDetails) => {
      if (!addresses.some((address) => address.id === addressId)) {
        return false;
      }

      setAddresses((current) =>
        current.map((address) =>
          address.id === addressId ? { ...address, ...details } : address,
        ),
      );
      return true;
    },
    [addresses],
  );

  const removeAddress = useCallback(
    (addressId: string) => {
      const removedAddress = addresses.find(
        (address) => address.id === addressId,
      );

      if (!removedAddress) {
        return false;
      }

      setAddresses((current) => {
        const remaining = current.filter(
          (address) => address.id !== addressId,
        );

        if (removedAddress.isDefault && remaining.length > 0) {
          remaining[0] = { ...remaining[0], isDefault: true };
        }

        return remaining;
      });
      return true;
    },
    [addresses],
  );

  const setDefaultAddress = useCallback(
    (addressId: string) => {
      if (!addresses.some((address) => address.id === addressId)) {
        return false;
      }

      setAddresses((current) =>
        current.map((address) => ({
          ...address,
          isDefault: address.id === addressId,
        })),
      );
      return true;
    },
    [addresses],
  );

  const value = useMemo(
    () => ({
      cartItems,
      wishlistIds,
      orders,
      addresses,
      isHydrated,
      addToCart,
      setCartQuantity,
      removeFromCart,
      toggleWishlist,
      removeFromWishlist,
      createOrder,
      findOrder,
      updateOrderStatus,
      addAddress,
      updateAddress,
      removeAddress,
      setDefaultAddress,
    }),
    [
      addToCart,
      addAddress,
      addresses,
      cartItems,
      createOrder,
      findOrder,
      isHydrated,
      orders,
      removeFromCart,
      removeFromWishlist,
      setCartQuantity,
      toggleWishlist,
      updateAddress,
      updateOrderStatus,
      removeAddress,
      setDefaultAddress,
      wishlistIds,
    ],
  );

  return (
    <StorefrontStateContext.Provider value={value}>
      {children}
    </StorefrontStateContext.Provider>
  );
}

export function useStorefrontState() {
  const context = useContext(StorefrontStateContext);

  if (!context) {
    throw new Error(
      "useStorefrontState must be used inside StorefrontStateProvider.",
    );
  }

  return context;
}
