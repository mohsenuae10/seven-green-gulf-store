import LangLink from "@/components/LangLink";
import { PriceDisplay } from "@/components/PriceDisplay";
import { useStorefront } from "@/data/storefront";
import { useCurrency } from "@/hooks/useCurrency";
import { useLanguage } from "@/hooks/useLanguage";
import { imageFallback, imageProps } from "@/lib/image";
import { productPath } from "@/seo/config";

/** Compact links to the products, shown at the end of the information pages. */
const ProductStrip = () => {
  const { language } = useLanguage();
  const { getPriceData } = useCurrency();
  const { products } = useStorefront();
  if (products.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-extrabold text-gray-900 mb-4">
        {language === "ar" ? "منتجات سفن جرين" : "Seven Green products"}
      </h2>
      <div className="grid sm:grid-cols-2 gap-3">
        {products.map((p) => (
          <LangLink
            key={p.id}
            to={productPath(p.id)}
            className="flex items-center gap-4 bg-white border border-[#E3EADF] rounded-2xl p-3 hover:border-primary transition-colors"
          >
            <img
              {...imageProps(p.images[0].url, [160, 384], "96px")}
              onError={imageFallback(p.images[0].url)}
              alt={p.text[language].name}
              width={96}
              height={96}
              loading="lazy"
              className="w-24 h-24 rounded-xl object-cover bg-[#E9F0E6]"
            />
            <span className="min-w-0">
              <span className="block font-bold text-gray-900 leading-snug">{p.text[language].name}</span>
              <span className="block mt-1.5 text-lg font-extrabold text-primary">
                <PriceDisplay {...getPriceData(p.price)} />
              </span>
              <span className="block text-xs text-[#5B6656]">{language === "ar" ? "شحن مجاني" : "Free shipping"}</span>
            </span>
          </LangLink>
        ))}
      </div>
    </section>
  );
};

export default ProductStrip;
