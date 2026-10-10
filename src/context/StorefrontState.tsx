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

const STORAGE_KEY = "abv-storefront-state";

export type CartItem = {
  key: string;
  productId: string;
  quantity: number;
  variants: Record<string, string>;
};

type StorefrontState = {
  cartItems: CartItem[];
  wishlistIds: string[];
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

function isCartItem(
  value: unknown,
  productIds: Set<string>,
): value is CartItem {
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

function readSavedState(): { cartItems: CartItem[]; wishlistIds: string[] } {
  const savedValue = window.localStorage.getItem(STORAGE_KEY);

  if (!savedValue) {
    return { cartItems: [], wishlistIds: [] };
  }

  const parsed: unknown = JSON.parse(savedValue);

  if (!isRecord(parsed)) {
    throw new Error("Saved storefront data must be an object.");
  }

  const cartItems = parsed.cartItems;
  const wishlistIds = parsed.wishlistIds;
  const productIds = new Set(products.map((product) => product.id));

  if (
    !Array.isArray(cartItems) ||
    !Array.isArray(wishlistIds) ||
    cartItems.some((item) => !isCartItem(item, productIds)) ||
    wishlistIds.some(
      (id) => typeof id !== "string" || !productIds.has(id),
    )
  ) {
    throw new Error("Saved storefront data has an invalid structure.");
  }

  return {
    cartItems: cartItems.filter((item): item is CartItem =>
      isCartItem(item, productIds),
    ),
    wishlistIds: [...new Set(wishlistIds)],
  };
}

export function StorefrontStateProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedState = readSavedState();
      setCartItems(savedState.cartItems);
      setWishlistIds(savedState.wishlistIds);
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
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cartItems, wishlistIds }),
      );
    } catch (error) {
      console.error("Unable to save ABV storefront data.", error);
    }
  }, [cartItems, isHydrated, wishlistIds]);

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

  const value = useMemo(
    () => ({
      cartItems,
      wishlistIds,
      isHydrated,
      addToCart,
      setCartQuantity,
      removeFromCart,
      toggleWishlist,
      removeFromWishlist,
    }),
    [
      addToCart,
      cartItems,
      isHydrated,
      removeFromCart,
      removeFromWishlist,
      setCartQuantity,
      toggleWishlist,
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
