import { SHAMPOO_ID, SOAP_ID } from "@/seo/config";
import { activeTiers, priceCart, type OffersConfig } from "../../supabase/functions/_shared/offers";

export interface Bundle {
  soap: number;
  shampoo: number;
}

/**
 * Price of a ready-made bundle, or `shown: false` when one of the offers it is
 * made of is off or saves nothing. Used by the offer cards and by the admin
 * preview, so the panel always tells what visitors really see.
 */
export const priceBundle = ({ soap, shampoo }: Bundle, unit: Bundle, offers: OffersConfig) => {
  const cart = priceCart(
    [
      { productId: SOAP_ID, quantity: soap, unitPrice: unit.soap },
      { productId: SHAMPOO_ID, quantity: shampoo, unitPrice: unit.shampoo },
    ].filter((l) => l.quantity > 0),
    offers,
  );
  const soapOffer = soap < 2 || activeTiers(offers, SOAP_ID, unit.soap).some((t) => t.qty === soap);
  const shampooOffer = shampoo === 0 || offers.together.some((t) => t.productId === SHAMPOO_ID && t.price < unit.shampoo);
  return { ...cart, shown: soapOffer && shampooOffer && cart.saved > 0 };
};
