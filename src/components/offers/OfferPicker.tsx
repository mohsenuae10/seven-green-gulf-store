import { useState } from "react";
import { PriceDisplay } from "@/components/PriceDisplay";
import { ProductQuantitySelector } from "@/components/product/ProductQuantitySelector";
import type { StoreProduct } from "@/data/storefront";
import { useCurrency } from "@/hooks/useCurrency";
import { useLanguage } from "@/hooks/useLanguage";
import type { OfferChoice } from "@/hooks/useOfferChoice";
import { useOffers } from "@/hooks/useOffers";
import { imageProps } from "@/lib/image";
import { SOAP_ID } from "@/seo/config";
import { activeTiers } from "../../../supabase/functions/_shared/offers";
import { SaveBadge, WasPrice } from "./OfferPrices";

const pieces = (n: number, isAr: boolean) => {
  if (!isAr) return n === 1 ? "1 piece" : `${n} pieces`;
  return n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتان" : `${n} قطع`;
};

const optionImage = (product: StoreProduct, qty: number) =>
  product.id === SOAP_ID && qty <= 3 ? { src: `/images/offers/soap-${qty}-sm.webp` } : imageProps(product.images[0].url, [160], "64px");

const optionClass = (on: boolean) =>
  `flex items-center gap-3 min-h-[76px] px-3 py-2 rounded-2xl border-2 cursor-pointer transition-colors ${
    on ? "border-primary bg-[#F1F6ED]" : "border-[#D3DCCD] bg-white hover:border-primary/50"
  }`;

/** Quantity offers as clear choices, plus the second product at its offer price. */
const OfferPicker = ({ product, choice }: { product: StoreProduct; choice: OfferChoice }) => {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const { getPriceData } = useCurrency();
  const offers = useOffers();
  const [showMore, setShowMore] = useState(false);
  const { qty, setQty, companion, withCompanion, setWithCompanion } = choice;

  const max = product.stock ?? 99;
  const tiers = activeTiers(offers, product.id, product.price).filter((t) => t.qty <= max);
  const options = [{ qty: 1, price: product.price }, ...tiers];
  const best = options[options.length - 1].qty;
  const stepper = <ProductQuantitySelector quantity={qty} onQuantityChange={setQty} maxQuantity={max} inStock={product.inStock} />;

  if (!product.inStock) return stepper;

  return (
    <div className="space-y-3">
      {tiers.length === 0 ? (
        stepper
      ) : (
        <>
          <fieldset className="space-y-2.5">
            <legend className="mb-2.5 text-base font-extrabold text-gray-900">{isAr ? "كم قطعة تحتاج؟" : "How many do you need?"}</legend>
            {options.map((o) => (
              <label key={o.qty} className={optionClass(qty === o.qty)}>
                <input
                  type="radio"
                  name={`qty-${product.id}`}
                  checked={qty === o.qty}
                  onChange={() => setQty(o.qty)}
                  className="w-5 h-5 shrink-0 accent-primary"
                />
                <img {...optionImage(product, o.qty)} alt="" width={64} height={54} className="w-16 h-[54px] shrink-0 rounded-lg object-cover bg-[#E9F0E6]" />
                <span className="flex-1 min-w-0 leading-snug">
                  <span className="block text-base font-extrabold text-gray-900">{pieces(o.qty, isAr)}</span>
                  {o.qty === best && <span className="block text-[13px] font-semibold text-primary">{isAr ? "الأوفر للقطعة" : "Lowest price per piece"}</span>}
                </span>
                <span className="flex flex-col items-end gap-1 shrink-0">
                  <PriceDisplay {...getPriceData(o.price)} className="text-lg font-extrabold text-gray-900 [&_.tabular-nums]:!font-extrabold" />
                  {o.qty > 1 && <SaveBadge amount={product.price * o.qty - o.price} />}
                </span>
              </label>
            ))}
          </fieldset>
          {showMore || qty > best ? (
            stepper
          ) : (
            <button type="button" onClick={() => setShowMore(true)} className="min-h-[44px] text-sm font-semibold text-primary underline underline-offset-4">
              {isAr ? "أحتاج كمية أخرى" : "I need another quantity"}
            </button>
          )}
        </>
      )}

      {companion && (
        <label className={optionClass(withCompanion)}>
          <input type="checkbox" checked={withCompanion} onChange={(e) => setWithCompanion(e.target.checked)} className="w-5 h-5 shrink-0 accent-primary" />
          <img {...imageProps(companion.product.images[0].url, [160], "64px")} alt="" width={64} height={54} className="w-16 h-[54px] shrink-0 rounded-lg object-cover bg-[#E9F0E6]" />
          <span className="flex-1 min-w-0 leading-snug">
            <span className="block text-[13px] font-semibold text-primary">{isAr ? "أضف معها" : "Add to it"}</span>
            <span className="block text-[15px] font-extrabold text-gray-900">{companion.product.text[language].name}</span>
          </span>
          <span className="flex flex-col items-end shrink-0">
            <PriceDisplay {...getPriceData(companion.extra)} className="text-lg font-extrabold text-gray-900 [&_.tabular-nums]:!font-extrabold" />
            <WasPrice amount={companion.product.price} className="text-sm" />
          </span>
        </label>
      )}
    </div>
  );
};

export default OfferPicker;
