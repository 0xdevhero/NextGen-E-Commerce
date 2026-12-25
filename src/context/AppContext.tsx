"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export interface AuthUser {
  user_id: number;
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  role: "customer" | "seller" | "support_agent" | "support_lead" | "admin";
  wallet_balance: number;
  must_change_password?: boolean;
  seller?: {
    seller_id: number;
    shop_name: string;
    contact: string;
  } | null;
}

export interface CartItem {
  product_id: number;
  variant_id?: number | null;
  variant_label?: string | null;
  product_name: string;
  price: number;
  image_url: string | null;
  quantity: number;
  max_stock: number;
}

interface AppContextType {
  user: AuthUser | null;
  loadingUser: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQty: (productId: number, qty: number, variantId?: number | null) => void;
  removeFromCart: (productId: number, variantId?: number | null) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
  liveStock: Record<number, number>;
  sseConnected: boolean;
  sidebarOpen: boolean;
  toggleSidebar: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [liveStock, setLiveStock] = useState<Record<number, number>>({});
  const [sseConnected, setSseConnected] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
    try {
      const saved = localStorage.getItem("nextgen_cart");
      if (saved) setCart(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, [refreshUser]);

  useEffect(() => {
    try {
      localStorage.setItem("nextgen_cart", JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  // Real-Time Stock Sync via Server-Sent Events (SSE)
  useEffect(() => {
    const evtSource = new EventSource("/api/products/stream");

    evtSource.addEventListener("connected", () => {
      setSseConnected(true);
    });

    evtSource.addEventListener("stock", (e) => {
      try {
        const data = JSON.parse((e as MessageEvent).data) as {
          productId: number;
          stockQuantity: number;
        };
        setLiveStock((prev) => ({ ...prev, [data.productId]: data.stockQuantity }));
      } catch {
        // ignore malformed events
      }
    });

    evtSource.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      evtSource.close();
    };
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  };

  const addToCart = (item: Omit<CartItem, "quantity">, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find(
        (c) =>
          c.product_id === item.product_id &&
          (c.variant_id ?? null) === (item.variant_id ?? null)
      );
      if (existing) {
        const nextQty = Math.min(existing.quantity + qty, item.max_stock);
        return prev.map((c) =>
          c.product_id === item.product_id &&
          (c.variant_id ?? null) === (item.variant_id ?? null)
            ? { ...c, quantity: nextQty, max_stock: item.max_stock }
            : c
        );
      }
      return [...prev, { ...item, quantity: Math.min(qty, item.max_stock) }];
    });
  };

  const updateQty = (productId: number, qty: number, variantId?: number | null) => {
    if (qty <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    setCart((prev) =>
      prev.map((c) =>
        c.product_id === productId && (variantId === undefined || (c.variant_id ?? null) === (variantId ?? null))
          ? { ...c, quantity: Math.min(qty, c.max_stock) }
          : c
      )
    );
  };

  const removeFromCart = (productId: number, variantId?: number | null) => {
    setCart((prev) =>
      prev.filter(
        (c) =>
          !(
            c.product_id === productId &&
            (variantId === undefined || (c.variant_id ?? null) === (variantId ?? null))
          )
      )
    );
  };

  const clearCart = () => setCart([]);

  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);
  const cartTotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

  return (
    <AppContext.Provider
      value={{
        user,
        loadingUser,
        refreshUser,
        logout,
        cart,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotal,
        liveStock,
        sseConnected,
        sidebarOpen,
        toggleSidebar,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
