"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
import {
  addCustomerWishlistItem,
  clearCustomerCart,
  fetchCustomerCart,
  fetchCustomerWishlist,
  removeCustomerCartItem,
  removeCustomerWishlistItem,
  setCustomerCartItem,
  type BackendCart,
  type BackendWishlistItem,
} from "@/services/storefrontApi";
import { useAuth } from "@/context/auth-context";

const STORAGE_KEY = "abv-storefront-state";

type StorefrontState = {
  cartItems: CartItem[];
  wishlistIds: string[];
  orders: MockOrder[];
  addresses: CustomerAddress[];
  isHydrated: boolean;
  /** Backend cart — populated when signed in, null otherwise */
  backendCart: BackendCart | null;
  /** Backend wishlist — populated when signed in, null otherwise */
  backendWishlist: BackendWishlistItem[] | null;
  addToCart: (
    productId: string,
    quantity: number,
    variants?: Record<string, string>,
  ) => void;
  setCartQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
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

function hasCartItemShape(value: unknown) {
  return (
    isRecord(value) &&
    typeof value.key === "string" &&
    typeof value.productId === "string" &&
    value.productId.length > 0 &&
    Number.isInteger(value.quantity) &&
    Number(value.quantity) > 0 &&
    isVariants(value.variants)
  );
}

function isCartItem(value: unknown): value is CartItem {
  return hasCartItemShape(value);
}

function isOrderItem(value: unknown): value is OrderItem {
  return (
    isRecord(value) &&
    hasCartItemShape(value) &&
    typeof value.name === "string" &&
    typeof value.slug === "string" &&
    typeof value.image === "string" &&
    typeof value.imageAlt === "string" &&
    typeof value.unitPrice === "number"
  );
}

function isMockOrder(value: unknown): value is MockOrder {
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
    value.items.every((item) => isOrderItem(item)) &&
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

  if (
    !Array.isArray(cartItems) ||
    !Array.isArray(wishlistIds) ||
    !Array.isArray(orders) ||
    cartItems.some((item) => !isCartItem(item)) ||
    wishlistIds.some((id) => typeof id !== "string" || !id.trim()) ||
    orders.some((order) => !isMockOrder(order))
  ) {
    throw new Error("Saved storefront data has an invalid structure.");
  }

  return {
    cartItems: cartItems.filter((item): item is CartItem => isCartItem(item)),
    wishlistIds: [...new Set(wishlistIds)],
    orders: orders.filter((order): order is MockOrder => isMockOrder(order)),
  };
}

export function StorefrontStateProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { account } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [orders, setOrders] = useState<MockOrder[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [backendCart, setBackendCart] = useState<BackendCart | null>(null);
  const [backendWishlist, setBackendWishlist] = useState<BackendWishlistItem[] | null>(null);

  // Track previous account id so we detect login/logout transitions
  const prevAccountIdRef = useRef<string | null>(null);

  // ─── Initial hydration from localStorage ──────────────────────────────────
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

  // ─── Sync from backend on login ───────────────────────────────────────────
  useEffect(() => {
    const currentId = account?.id ?? null;
    const prevId = prevAccountIdRef.current;

    // User just logged in (null → id)
    if (currentId && currentId !== prevId) {
      prevAccountIdRef.current = currentId;

      // Fetch backend cart and merge local items into it
      fetchCustomerCart()
        .then((cart) => {
          if (!cart) return;
          setBackendCart(cart);

          // Merge any local (guest) cart items that have a variantId-style key
          // into the backend cart, then replace local state with backend state.
          const backendVariantIds = new Set(cart.items.map((i) => i.variantId));
          const localOnlyItems = cartItems.filter(
            (item) => !backendVariantIds.has(item.productId),
          );

          // Push local-only items to backend (fire and forget, errors silently ignored)
          const pushLocal = localOnlyItems.map((item) =>
            setCustomerCartItem(item.productId, item.quantity).catch(() => null),
          );

          // After pushing local items, re-fetch for canonical state
          Promise.all(pushLocal)
            .then(() => fetchCustomerCart())
            .then((merged) => {
              if (merged) setBackendCart(merged);
            })
            .catch(() => {});
        })
        .catch(() => {});

      // Fetch backend wishlist and merge with local
      fetchCustomerWishlist()
        .then((items) => {
          setBackendWishlist(items);
          if (items.length > 0) {
            setWishlistIds((current) => [
              ...new Set([...current, ...items.map((i) => i.productId)]),
            ]);
          }
        })
        .catch(() => {});
    }

    // User just logged out (id → null)
    if (!currentId && prevId) {
      prevAccountIdRef.current = null;
      setBackendCart(null);
      setBackendWishlist(null);
    }
  }, [account, cartItems]);

  // ─── Persist to localStorage ──────────────────────────────────────────────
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

  // ─── Cart actions ─────────────────────────────────────────────────────────
  const addToCart = useCallback(
    (
      productId: string,
      quantity: number,
      variants: Record<string, string> = {},
    ) => {
      if (!productId || typeof productId !== "string") {
        throw new Error("Invalid product ID.");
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
        const newQuantity = matchingItem
          ? matchingItem.quantity + quantity
          : quantity;

        // Mirror to backend if signed in (productId is the variantId for backend items)
        if (account) {
          void setCustomerCartItem(productId, newQuantity)
            .then((cart) => setBackendCart(cart))
            .catch(() => {});
        }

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
    [account],
  );

  const setCartQuantity = useCallback(
    (key: string, quantity: number) => {
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new Error("Cart quantity must be a positive whole number.");
      }

      setCartItems((current) => {
        const item = current.find((i) => i.key === key);
        // Mirror to backend
        if (account && item) {
          void setCustomerCartItem(item.productId, quantity)
            .then((cart) => setBackendCart(cart))
            .catch(() => {});
        }
        return current.map((i) => (i.key === key ? { ...i, quantity } : i));
      });
    },
    [account],
  );

  const removeFromCart = useCallback(
    (key: string) => {
      setCartItems((current) => {
        const item = current.find((i) => i.key === key);
        if (account && item) {
          void removeCustomerCartItem(item.productId)
            .then((cart) => setBackendCart(cart))
            .catch(() => {});
        }
        return current.filter((i) => i.key !== key);
      });
    },
    [account],
  );

  const clearCart = useCallback(() => {
    setCartItems([]);
    setBackendCart(null);
    if (account) {
      void clearCustomerCart().catch(() => {});
    }
  }, [account]);

  // ─── Wishlist actions ─────────────────────────────────────────────────────
  const toggleWishlist = useCallback(
    (productId: string) => {
      if (!productId || typeof productId !== "string") {
        throw new Error("Invalid product ID.");
      }

      setWishlistIds((current) => {
        const exists = current.includes(productId);
        const next = exists
          ? current.filter((id) => id !== productId)
          : [...current, productId];

        if (exists) {
          void removeCustomerWishlistItem(productId)
            .then(() => {
              if (backendWishlist) {
                setBackendWishlist((w) =>
                  w ? w.filter((i) => i.productId !== productId) : w,
                );
              }
            })
            .catch(() => {});
        } else {
          void addCustomerWishlistItem(productId)
            .then(() => fetchCustomerWishlist())
            .then((items) => setBackendWishlist(items))
            .catch(() => {});
        }
        return next;
      });
    },
    [backendWishlist],
  );

  const removeFromWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((current) => {
        const next = current.filter((id) => id !== productId);
        void removeCustomerWishlistItem(productId)
          .then(() => {
            if (backendWishlist) {
              setBackendWishlist((w) =>
                w ? w.filter((i) => i.productId !== productId) : w,
              );
            }
          })
          .catch(() => {});
        return next;
      });
    },
    [backendWishlist],
  );

  // ─── Orders ───────────────────────────────────────────────────────────────
  const createOrder = useCallback(
    (details: CheckoutDetails) => {
      if (cartItems.length === 0) {
        throw new Error("Cannot create an order from an empty cart.");
      }

      const orderItems = cartItems.map((item): OrderItem => {
        const product = products.find((entry) => entry.id === item.productId);

        return {
          ...item,
          name: product?.name ?? "Attraction Item",
          slug: product?.slug ?? item.productId,
          image: product?.image ?? "/assets/abv-logo.png",
          imageAlt: product?.imageAlt ?? "Product image",
          unitPrice: product?.price ?? 10000,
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

  // ─── Addresses ────────────────────────────────────────────────────────────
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

  // ─── Context value ────────────────────────────────────────────────────────
  const value = useMemo(
    () => ({
      cartItems,
      wishlistIds,
      orders,
      addresses,
      isHydrated,
      backendCart,
      backendWishlist,
      addToCart,
      setCartQuantity,
      removeFromCart,
      clearCart,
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
      backendCart,
      backendWishlist,
      cartItems,
      createOrder,
      findOrder,
      isHydrated,
      orders,
      removeFromCart,
      clearCart,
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
