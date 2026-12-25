import FaqList from "@/components/FaqList";
import type { ProductTexts } from "@/data/storefront";
import { useLanguage } from "@/hooks/useLanguage";

/**
 * Product details as plain sections one under the other. (They used to be
 * tabs: everything except the first tab was missing from the page for search
 * and AI engines, and easy to miss for customers.) Empty sections are hidden.
 */
const ProductContent = ({ text }: { text: ProductTexts }) => {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const h2 = "text-2xl font-extrabold text-gray-900 mb-4";

  return (
    <div className="space-y-12">
      {text.features.length > 0 && (
        <section>
          <h2 className={h2}>{isAr ? "أهم ما يميزه" : "Key points"}</h2>
          <ul className="space-y-2.5 text-[#46523F] leading-loose">
            {text.features.map((f) => (
              <li key={f} className="flex gap-3">
                <span className="mt-3 w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {text.howToUse.length > 0 && (
        <section>
          <h2 className={h2}>{isAr ? "طريقة الاستخدام" : "How to use"}</h2>
          <ol className="space-y-3 text-[#46523F] leading-loose">
            {text.howToUse.map((step, i) => (
              <li key={step} className="flex gap-4">
                <span className="w-8 h-8 rounded-full bg-primary text-white font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {text.ingredients.length > 0 && (
        <section>
          <h2 className={h2}>{isAr ? "النباتات المذكورة على العبوة" : "Plants named on the pack"}</h2>
          <dl className="grid sm:grid-cols-2 gap-3">
            {text.ingredients.map((i) => (
              <div key={i.name} className="p-4 bg-[#F6F8F4] border border-[#E3EADF] rounded-2xl">
                <dt className="font-bold text-gray-900">{i.name}</dt>
                {i.benefit && <dd className="mt-1 text-sm text-[#46523F] leading-relaxed">{i.benefit}</dd>}
              </div>
            ))}
          </dl>
        </section>
      )}

      {text.specs.length > 0 && (
        <section>
          <h2 className={h2}>{isAr ? "المواصفات" : "Specifications"}</h2>
          <dl className="divide-y divide-[#E3EADF] border border-[#E3EADF] rounded-2xl bg-white">
            {text.specs.map((s) => (
              <div key={s.label} className="flex justify-between gap-6 px-4 py-3">
                <dt className="font-semibold text-gray-900">{s.label}</dt>
                <dd className="text-[#46523F] text-end">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {text.faq.length > 0 && (
        <section id="faq">
          <h2 className={h2}>{isAr ? "أسئلة شائعة عن المنتج" : "Questions about this product"}</h2>
          <FaqList items={text.faq} />
        </section>
      )}
    </div>
  );
};

export default ProductContent;
