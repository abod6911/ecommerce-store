"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { calculateCartSummary } from "@/lib/utils";
import { SAUDI_CITIES } from "@/data/mockData";

export interface CartItem {
  id: string;
  type: "PHYSICAL_BOOK" | "EBOOK" | "COURSE" | "CONSULTATION";
  title: string;
  price: number;
  originalPrice?: number;
  coverImage?: string;
  quantity: number;
  deliveryCity?: string;
  selectedSlot?: string;
  selectedDate?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  shippingCost: number;
  paymentMethod: string;
  setPaymentMethod: (method: string) => void;
  subtotal: number;
  vatAmount: number;
  total: number;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function clampCartQty(qty: unknown): number {
  const num = Math.floor(Number(qty));
  if (!Number.isFinite(num) || num < 1) return 1;
  return Math.min(50, num);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState("جدة");
  const [paymentMethod, setPaymentMethod] = useState("MADA");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    try {
      const saved = localStorage.getItem("alshawa_cart_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setItems(
            parsed
              .filter((i: any) => i && typeof i.id === "string" && Number(i.price) >= 0)
              .map((i: any) => ({ ...i, quantity: clampCartQty(i.quantity) }))
          );
        }
      }
      const savedCity = localStorage.getItem("alshawa_city_v1");
      if (savedCity && SAUDI_CITIES.some((c) => c.name === savedCity)) {
        setSelectedCity(savedCity);
      }
    } catch (e) {
      console.error("Failed to load cart", e);
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      try {
        localStorage.setItem("alshawa_cart_v1", JSON.stringify(items));
        localStorage.setItem("alshawa_city_v1", selectedCity);
      } catch (e) {
        console.warn("Failed to persist cart", e);
      }
    }
  }, [items, selectedCity, isMounted]);

  const shippingCost = 0;

  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const { vatAmount, total } = calculateCartSummary(subtotal, 0);
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);

  const addItem = (item: Omit<CartItem, "quantity">, quantity = 1) => {
    const safeAdd = clampCartQty(quantity);
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id
            ? { ...i, quantity: clampCartQty(i.quantity + safeAdd) }
            : i
        );
      }
      return [...prev, { ...item, quantity: safeAdd }];
    });
    setIsCartOpen(true);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    const safeDelta = Math.trunc(Number(delta) || 0);
    setItems((prev) =>
      prev
        .map((i) => {
          if (i.id === id) {
            const newQty = i.quantity + safeDelta;
            return newQty > 0 ? { ...i, quantity: Math.min(50, newQty) } : null;
          }
          return i;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        selectedCity,
        setSelectedCity,
        shippingCost,
        paymentMethod,
        setPaymentMethod,
        subtotal,
        vatAmount,
        total,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
