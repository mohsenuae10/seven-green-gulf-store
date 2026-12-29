import { useState } from "react";
import { useCart, type CartItem } from "@/contexts/CartContext";
import { useStorefront, type StoreProduct } from "@/data/storefront";
import { useOffers } from "@/hooks/useOffers";
import { priceCart } from "../../supabase/functions/_shared/offers";

export const toCartItem = (p: StoreProduct): Omit<CartItem, "quantity"> => ({
  productId: p.id,
  name: p.text.ar.name,
  nameEn: p.text.en.name,
  price: p.price,
  image: p.images[0].url,
});

/** What the visitor picked on a product page: how many pieces, and the second product at its offer price. */
export const useOfferChoice = (product: StoreProduct | undefined) => {
  const { products } = useStorefront();
  const offers = useOffers();
  const { addItem, setItemQuantity } = useCart();
  const [picked, setPicked] = useState({ productId: "", qty: 1, both: false });
  // Opening another product starts again from one piece.
  const { qty, both } = picked.productId === product?.id ? picked : { qty: 1, both: false };
  const pick = (change: { qty?: number; both?: boolean }) =>
    setPicked({ productId: product?.id ?? "", qty, both, ...change });

  const price = (lines: { product: StoreProduct; quantity: number }[]) =>
    priceCart(lines.map((l) => ({ productId: l.product.id, quantity: l.quantity, unitPrice: l.product.price })), offers);

  const rule = offers.together.find((t) => t.productId === product?.id || t.withProductId === product?.id);
  const otherId = rule && (rule.productId === product?.id ? rule.withProductId : rule.productId);
  const other = products.find((p) => p.id === otherId && p.inStock);

  const alone = product ? [{ product, quantity: qty }] : [];
  const together = other ? [...alone, { product: other, quantity: 1 }] : alone;
  const extra = price(together).total - price(alone).total;
  const companion = other && extra < other.price ? { product: other, extra } : undefined;

  const lines = both && companion ? together : alone;
  const { total, saved } = price(lines);

  return {
    qty,
    setQty: (next: number) => pick({ qty: next }),
    companion,
    withCompanion: both && !!companion,
    setWithCompanion: (next: boolean) => pick({ both: next }),
    total,
    saved,
    addToCart: () => lines.forEach((l) => addItem(toCartItem(l.product), l.quantity)),
    /** "Buy now": the cart gets exactly the chosen quantities (pressing twice never doubles them). */
    putInCart: () => lines.forEach((l) => setItemQuantity(toCartItem(l.product), l.quantity)),
  };
};

export type OfferChoice = ReturnType<typeof useOfferChoice>;
