import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useOffers } from "@/hooks/useOffers";
import { trackAddToCart } from "@/lib/metaPixel";
import { priceCart } from "../../supabase/functions/_shared/offers";

export interface CartItem {
  productId: string;
  name: string;
  nameEn: string;
  price: number;
  image: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  /** "Buy now": puts this product in the cart with EXACTLY `qty` (never adds on top). */
  setItemQuantity: (item: Omit<CartItem, "quantity">, qty: number) => void;
  /** Replaces the whole cart (used when resuming an order from a reminder link). */
  replaceCart: (items: CartItem[]) => void;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  totalItems: number;
  /** What the customer pays, offers included. */
  totalPrice: number;
  /** How much the offers take off the normal prices. */
  totalSaved: number;
  /** Price of one cart line: normal and with offers. */
  linePrice: (productId: string) => { subtotal: number; total: number };
}

const CartContext = createContext<CartContextType | null>(null);

const STORAGE_KEY = "sg_cart";

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const offers = useOffers();
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage unavailable (private mode) — cart still works in memory
    }
  }, [items]);

  const addItem = (item: Omit<CartItem, "quantity">, qty = 1) => {
    trackAddToCart({
      contentId: item.productId,
      contentName: item.nameEn || item.name,
      value: priceCart([{ productId: item.productId, quantity: qty, unitPrice: item.price }], offers).total,
      quantity: qty,
    });
    setItems(prev => {
      const existing = prev.find(i => i.productId === item.productId);
      if (existing) {
        return prev.map(i =>
          i.productId === item.productId
            ? { ...i, quantity: i.quantity + qty }
            : i
        );
      }
      return [...prev, { ...item, quantity: qty }];
    });
  };

  const setItemQuantity = (item: Omit<CartItem, "quantity">, qty: number) => {
    const quantity = Math.max(1, Math.floor(qty));
    trackAddToCart({
      contentId: item.productId,
      contentName: item.nameEn || item.name,
      value: priceCart([{ productId: item.productId, quantity, unitPrice: item.price }], offers).total,
      quantity,
    });
    setItems(prev =>
      prev.some(i => i.productId === item.productId)
        ? prev.map(i => (i.productId === item.productId ? { ...i, ...item, quantity } : i))
        : [...prev, { ...item, quantity }]
    );
  };

  const replaceCart = (next: CartItem[]) => setItems(next);

  const removeItem = (productId: string) =>
    setItems(prev => prev.filter(i => i.productId !== productId));

  const updateQty = (productId: string, qty: number) => {
    if (qty <= 0) return removeItem(productId);
    setItems(prev =>
      prev.map(i => (i.productId === productId ? { ...i, quantity: qty } : i))
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  const priced = priceCart(items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.price })), offers);
  const linePrice = (productId: string) => priced.lines.find((l) => l.productId === productId) ?? { subtotal: 0, total: 0 };

  return (
    <CartContext.Provider value={{ items, addItem, setItemQuantity, replaceCart, removeItem, updateQty, clearCart, totalItems, totalPrice: priced.total, totalSaved: priced.saved, linePrice }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
};
