import { Plus } from "lucide-react";
import { PriceDisplay } from "@/components/PriceDisplay";
import { useCart } from "@/contexts/CartContext";
import { useCurrency } from "@/hooks/useCurrency";
import { useLanguage } from "@/hooks/useLanguage";
import { useOffers } from "@/hooks/useOffers";
import { activeTiers, priceCart } from "../../../supabase/functions/_shared/offers";

/** In the cart and at checkout: "third piece for 20 instead of 49", when one more piece reaches an offer. */
const OfferNudge = ({ disabled = false }: { disabled?: boolean }) => {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const { getPriceData } = useCurrency();
  const { items, updateQty } = useCart();
  const offers = useOffers();

  for (const item of items) {
    const next = item.quantity + 1;
    if (!activeTiers(offers, item.productId, item.price).some((t) => t.qty === next)) continue;
    const cost = (quantity: number) => priceCart([{ productId: item.productId, quantity, unitPrice: item.price }], offers).total;
    const extra = cost(next) - cost(item.quantity);
    if (extra <= 0 || extra >= item.price) continue;

    const label = isAr
      ? next === 2 ? "القطعة الثانية بـ" : next === 3 ? "القطعة الثالثة بـ" : "قطعة إضافية بـ"
      : next === 2 ? "Second piece for" : next === 3 ? "Third piece for" : "One more for";
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => updateQty(item.productId, next)}
        className="w-full min-h-[52px] flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-[#7E9A70] bg-[#F1F6ED] px-3 py-2 text-start disabled:opacity-50"
      >
        <span className="text-[15px] font-extrabold text-[#1F2A1B] leading-snug">
          {label} <PriceDisplay {...getPriceData(extra)} className="[&_.tabular-nums]:!font-extrabold [&_img]:w-3.5 [&_img]:h-3.5" />{" "}
          <span className="text-[13px] font-medium text-[#5B6656]">
            {isAr ? "بدل" : "instead of"} <PriceDisplay {...getPriceData(item.price)} className="[&_img]:w-3 [&_img]:h-3" />
          </span>
        </span>
        <span className="shrink-0 h-9 px-3 rounded-lg bg-primary text-white text-sm font-extrabold flex items-center gap-1">
          <Plus className="w-4 h-4" />
          {isAr ? "أضف" : "Add"}
        </span>
      </button>
    );
  }
  return null;
};

export default OfferNudge;
