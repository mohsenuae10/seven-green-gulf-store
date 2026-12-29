import { useNavigate } from "react-router-dom";
import { PriceDisplay } from "@/components/PriceDisplay";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useStorefront } from "@/data/storefront";
import { useCurrency } from "@/hooks/useCurrency";
import { useLangPath, useLanguage } from "@/hooks/useLanguage";
import { toCartItem } from "@/hooks/useOfferChoice";
import { useOffers } from "@/hooks/useOffers";
import { priceBundle } from "@/lib/offerBundles";
import { SHAMPOO_ID, SOAP_ID } from "@/seo/config";
import { SaveBadge, WasPrice } from "./OfferPrices";

const CARDS = [
  { id: "soap-3", soap: 3, shampoo: 0, ar: "3 صابونات", en: "3 soap bars", noteAr: "لك وللعائلة، أو قطعة للبيت وقطعة للسفر.", noteEn: "For the family, or one for home and one for travel." },
  { id: "soap-shampoo", soap: 1, shampoo: 1, ar: "صابونة + شامبو 500 مل", en: "Soap bar + 500 ml shampoo", noteAr: "الشامبو للبيت، والصابونة للحقيبة والسفر.", noteEn: "Shampoo at home, the bar in your travel bag." },
  { id: "soap-3-shampoo", soap: 3, shampoo: 1, ar: "3 صابونات + شامبو 500 مل", en: "3 soap bars + 500 ml shampoo", noteAr: "تجمع العرضين معًا في طلب واحد.", noteEn: "Both offers together in one order." },
];

/** The offers as cards (home page and products page). A card shows only while its offers are on and really save money. */
const OffersSection = () => {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const langPath = useLangPath();
  const navigate = useNavigate();
  const { getPriceData } = useCurrency();
  const { items, setItemQuantity } = useCart();
  const { products } = useStorefront();
  const offers = useOffers();

  const soap = products.find((p) => p.id === SOAP_ID);
  const shampoo = products.find((p) => p.id === SHAMPOO_ID);

  const cards = CARDS.map((card) => {
    const lines = [
      { product: soap, quantity: card.soap },
      { product: shampoo, quantity: card.shampoo },
    ].filter((l) => l.quantity > 0);
    if (lines.some((l) => !l.product?.inStock || (l.product.stock ?? 99) < l.quantity)) return null;
    const { shown, total, subtotal, saved } = priceBundle(card, { soap: soap?.price ?? 0, shampoo: shampoo?.price ?? 0 }, offers);
    return shown ? { ...card, lines, total, subtotal, saved } : null;
  }).filter((c) => c !== null);
  if (cards.length === 0) return null;

  const order = (card: (typeof cards)[number]) => {
    // At least the offer's quantities: pressing twice never doubles the order.
    card.lines.forEach((l) => {
      const inCart = items.find((i) => i.productId === l.product.id)?.quantity ?? 0;
      setItemQuantity(toCartItem(l.product), Math.max(inCart, l.quantity));
    });
    navigate(langPath("/order"));
  };

  return (
    <section id="offers" className="scroll-mt-20" dir={isAr ? "rtl" : "ltr"}>
      <h2 className="text-2xl md:text-3xl font-black text-gray-900">{isAr ? "عروض التوفير" : "Bundle offers"}</h2>
      <p className="mt-1 mb-5 text-[#46523F]">{isAr ? "الشحن مجاني على كل العروض." : "Free shipping on every offer."}</p>
      <ul className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <li key={card.id} className="bg-white rounded-2xl border border-[#D3DCCD] overflow-hidden flex md:flex-col">
            <img
              src={`/images/offers/${card.id}.webp`}
              alt={isAr ? card.ar : card.en}
              width={800}
              height={800}
              loading="lazy"
              // The two background colours continue the photo, so it is never cropped.
              className="w-[38%] h-auto md:w-full md:aspect-square object-contain shrink-0 bg-[linear-gradient(#DFE9D8_50%,#D7E3CF_50%)]"
            />
            <div className="flex-1 min-w-0 p-3.5 md:p-4 flex flex-col gap-1.5">
              <h3 className="text-base md:text-lg font-extrabold text-gray-900 leading-snug">{isAr ? card.ar : card.en}</h3>
              <p className="text-[13px] md:text-sm text-[#46523F] leading-relaxed">{isAr ? card.noteAr : card.noteEn}</p>
              <div className="mt-auto pt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <PriceDisplay {...getPriceData(card.total)} className="text-2xl font-extrabold text-primary [&_.tabular-nums]:!font-extrabold" />
                <WasPrice amount={card.subtotal} className="text-sm" />
                <SaveBadge amount={card.saved} />
              </div>
              <Button data-early={`offer:${card.id}`} onClick={() => order(card)} className="mt-1.5 h-11 rounded-xl text-sm font-extrabold bg-primary hover:bg-primary/90 text-white">
                {isAr ? "اطلب العرض" : "Order this offer"}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default OffersSection;
