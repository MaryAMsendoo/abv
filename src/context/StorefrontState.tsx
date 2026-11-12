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
import type { CartItem } from "@/types/cart";
import type { AddressDetails, CustomerAddress } from "@/types/address";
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
  addresses: CustomerAddress[];
  isHydrated: boolean;
  /** Backend cart — populated when signed in, null otherwise */
  backendCart: BackendCart | null;
  /**
   * Items in the cart, for the header and tab bar badges: the saved cart
   * when signed in (the same on every device), this device's cart for guests.
   */
  cartCount: number;
  /** False while a signed-in customer's saved cart is still loading. */
  cartReady: boolean;
  /** Loads the saved cart again (e.g. after it changed on another device). */
  refreshCart: () => void;
  /** Backend wishlist — populated when signed in, null otherwise */
  backendWishlist: BackendWishlistItem[] | null;
  addToCart: (
    productId: string,
    quantity: number,
    variants?: Record<string, string>,
    variantId?: string,
    product?: {
      name: string;
      slug: string;
      image: string;
      imageAlt: string;
      priceKobo: number;
      availableQuantity: number;
    },
  ) => Promise<void>;
  setCartQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  /** Removes several lines at once (e.g. every sold-out item), one request at a time. */
  removeManyFromCart: (keys: string[]) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  /**
   * Keeps only these saved products on this device, dropping ones that no
   * longer exist in the shop, so the heart count matches the wishlist page.
   */
  pruneWishlist: (keep: string[]) => void;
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
    (value.variantId === undefined || typeof value.variantId === "string") &&
    (value.name === undefined || typeof value.name === "string") &&
    (value.slug === undefined || typeof value.slug === "string") &&
    (value.image === undefined || typeof value.image === "string") &&
    (value.imageAlt === undefined || typeof value.imageAlt === "string") &&
    (value.priceKobo === undefined ||
      (typeof value.priceKobo === "number" &&
        Number.isFinite(value.priceKobo) &&
        value.priceKobo >= 0)) &&
    (value.availableQuantity === undefined ||
      (typeof value.availableQuantity === "number" &&
        Number.isInteger(value.availableQuantity) &&
        value.availableQuantity >= 0)) &&
    isVariants(value.variants)
  );
}

function isCartItem(value: unknown): value is CartItem {
  return hasCartItemShape(value);
}

function matchesCartKey(item: CartItem, key: string) {
  return (
    item.key === key ||
    item.variantId === key ||
    (!item.variantId && item.productId === key)
  );
}

function readSavedState(): {
  cartItems: CartItem[];
  wishlistIds: string[];
} {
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

  if (
    !Array.isArray(cartItems) ||
    !Array.isArray(wishlistIds) ||
    cartItems.some((item) => !isCartItem(item)) ||
    wishlistIds.some((id) => typeof id !== "string" || !id.trim())
  ) {
    throw new Error("Saved storefront data has an invalid structure.");
  }

  return {
    cartItems: cartItems.filter((item): item is CartItem => isCartItem(item)),
    wishlistIds: [...new Set(wishlistIds)],
  };
}

export function StorefrontStateProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { account, loading: authLoading } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [backendCart, setBackendCart] = useState<BackendCart | null>(null);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [backendWishlist, setBackendWishlist] = useState<BackendWishlistItem[] | null>(null);

  // Track previous account id so we detect login/logout transitions
  const prevAccountIdRef = useRef<string | null>(null);

  // ─── Initial hydration from localStorage ──────────────────────────────────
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

  // The guest cart, read when the customer signs in.
  const cartItemsRef = useRef(cartItems);
  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);

  const refreshCart = useCallback(() => {
    if (!account) return;
    fetchCustomerCart()
      .then((cart) => setBackendCart(cart))
      .catch(() => {})
      .finally(() => setCartLoaded(true));
  }, [account]);

  // ─── Sync from backend on login ───────────────────────────────────────────
  // Signed in, the saved cart is the only cart: what was added as a guest on
  // this device moves into it, and this device keeps no copy, so the cart is
  // the same on every device and never passes to another account.
  useEffect(() => {
    if (!isHydrated) return;
    const currentId = account?.id ?? null;
    const prevId = prevAccountIdRef.current;

    // User just logged in (null → id)
    if (currentId && currentId !== prevId) {
      prevAccountIdRef.current = currentId;
      setCartLoaded(false);
      const guestItems = cartItemsRef.current;
      setCartItems([]);

      void (async () => {
        try {
          if (guestItems.length > 0) {
            const saved = await fetchCustomerCart();
            const savedIds = new Set(saved.items.map((item) => item.variantId));
            for (const item of guestItems) {
              const variantId = item.variantId ?? item.productId;
              if (savedIds.has(variantId)) continue;
              // A choice that's no longer sold is dropped.
              await setCustomerCartItem(variantId, item.quantity).catch(() => null);
            }
          }
          setBackendCart(await fetchCustomerCart());
        } catch {
          // The cart page offers to try again by reloading.
        } finally {
          setCartLoaded(true);
        }
      })();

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
      setCartItems([]);
    }
  }, [account, isHydrated]);

  // Changes made on another device show when the customer comes back here.
  useEffect(() => {
    if (!account) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshCart();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [account, refreshCart]);

  // ─── Persist to localStorage ──────────────────────────────────────────────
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

  // ─── Cart actions ─────────────────────────────────────────────────────────
  const addToCart = useCallback(
    async (
      productId: string,
      quantity: number,
      variants: Record<string, string> = {},
      variantId?: string,
      product?: {
        name: string;
        slug: string;
        image: string;
        imageAlt: string;
        priceKobo: number;
        availableQuantity: number;
      },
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
      const cartProductId = variantId ?? productId;
      const key = `${cartProductId}:${JSON.stringify(
        Object.entries(normalizedVariants),
      )}`;
      const localItem = cartItems.find((item) => item.key === key);
      let newQuantity = localItem?.quantity ?? 0;

      if (account) {
        const currentCart = await fetchCustomerCart();
        const backendQuantity =
          currentCart.items.find((item) => item.variantId === cartProductId)
            ?.quantity ?? 0;
        newQuantity = (backendQuantity > 0 ? backendQuantity : newQuantity) + quantity;
        const updatedCart = await setCustomerCartItem(cartProductId, newQuantity);
        setBackendCart(updatedCart);
        return;
      }
      newQuantity += quantity;

      setCartItems((current) => {
        const matchingItem = current.find((item) => item.key === key);
        const updatedItem: CartItem = {
          ...matchingItem,
          key,
          productId,
          ...(variantId ? { variantId } : {}),
          quantity: newQuantity,
          variants: normalizedVariants,
          ...(product ?? {}),
        };
        return matchingItem
          ? current.map((item) => (item.key === key ? updatedItem : item))
          : [...current, updatedItem];
      });
    },
    [account, cartItems],
  );

  const setCartQuantity = useCallback(
    (key: string, quantity: number) => {
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new Error("Cart quantity must be a positive whole number.");
      }

      setCartItems((current) =>
        current.map((cartItem) => (matchesCartKey(cartItem, key) ? { ...cartItem, quantity } : cartItem)),
      );
      if (!account) return;
      // Signed in, the key is the variant ID: update the saved cart even when
      // the line was added on another device.
      setBackendCart((cart) =>
        cart
          ? { ...cart, items: cart.items.map((item) => (item.variantId === key ? { ...item, quantity } : item)) }
          : cart,
      );
      void setCustomerCartItem(key, quantity)
        .then((cart) => setBackendCart(cart))
        .catch((error: unknown) => console.error("Unable to update the saved cart quantity.", error));
    },
    [account],
  );

  const removeFromCart = useCallback((key: string) => removeManyFromCartRef.current([key]), []);

  const removeManyFromCart = useCallback(
    (keys: string[]) => {
      if (keys.length === 0) return;
      setCartItems((current) =>
        current.filter((cartItem) => !keys.some((key) => matchesCartKey(cartItem, key))),
      );
      if (!account) return;
      // Signed in, the keys are variant IDs. Hide them at once, then remove
      // them in turn so the last reply holds every removal.
      setBackendCart((cart) =>
        cart ? { ...cart, items: cart.items.filter((item) => !keys.includes(item.variantId)) } : cart,
      );
      void (async () => {
        let latest: BackendCart | null = null;
        for (const key of keys) latest = await removeCustomerCartItem(key);
        if (latest) setBackendCart(latest);
      })().catch((error: unknown) =>
        console.error("Unable to remove the items from the saved cart.", error),
      );
    },
    [account],
  );

  // removeFromCart is declared above removeManyFromCart; this keeps it current.
  const removeManyFromCartRef = useRef(removeManyFromCart);
  useEffect(() => {
    removeManyFromCartRef.current = removeManyFromCart;
  }, [removeManyFromCart]);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setBackendCart((cart) => (cart ? { ...cart, items: [], subtotalKobo: "0" } : cart));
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

  const pruneWishlist = useCallback((keep: string[]) => {
    const allowed = new Set(keep);
    setWishlistIds((current) => {
      const next = current.filter((id) => allowed.has(id));
      return next.length === current.length ? current : next;
    });
  }, []);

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

  const cartCount = account
    ? (backendCart?.items ?? []).reduce((count, item) => count + item.quantity, 0)
    : cartItems.reduce((count, item) => count + item.quantity, 0);
  const cartReady = isHydrated && !authLoading && (!account || cartLoaded);

  // ─── Context value ────────────────────────────────────────────────────────
  const value = useMemo(
    () => ({
      cartItems,
      wishlistIds,
      addresses,
      isHydrated,
      backendCart,
      cartCount,
      cartReady,
      refreshCart,
      backendWishlist,
      addToCart,
      setCartQuantity,
      removeFromCart,
      removeManyFromCart,
      clearCart,
      toggleWishlist,
      removeFromWishlist,
      pruneWishlist,
      addAddress,
      updateAddress,
      removeAddress,
      setDefaultAddress,
    }),
    [
      addToCart,
      addAddress,
      pruneWishlist,
      addresses,
      backendCart,
      cartCount,
      cartReady,
      refreshCart,
      backendWishlist,
      cartItems,
      isHydrated,
      removeFromCart,
      removeManyFromCart,
      clearCart,
      removeFromWishlist,
      setCartQuantity,
      toggleWishlist,
      updateAddress,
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
