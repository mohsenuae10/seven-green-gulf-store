import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Minus, Plus, RefreshCw, ShoppingCart, Truck, Zap } from "lucide-react";
import FaqList from "@/components/FaqList";
import LangLink from "@/components/LangLink";
import { PriceDisplay } from "@/components/PriceDisplay";
import { ProductImageGallery } from "@/components/product/ProductImageGallery";
import { Button } from "@/components/ui/button";
import { COMMON_FAQ, navLabel } from "@/content/pages";
import { useCart } from "@/contexts/CartContext";
import { useStorefront } from "@/data/storefront";
import { useCurrency } from "@/hooks/useCurrency";
import { useLangPath, useLanguage, type Language } from "@/hooks/useLanguage";
import { useToast } from "@/hooks/use-toast";
import { trackViewContent } from "@/lib/metaPixel";
import Seo from "@/seo/Seo";
import { productPath } from "@/seo/config";

export interface LandingText {
  headline: string;
  subheadline: string;
  pointsTitle: string;
  points: { title: string; text: string }[];
  closing: string;
}

interface ProductLandingProps {
  productId: string;
  path: string;
  texts: Record<Language, LandingText>;
}

/**
 * Page for ad campaigns: one product, no menus, straight to checkout. Price,
 * photos, steps and answers come from the store data, so an ad never shows a
 * price or a promise that differs from the product itself.
 */
const ProductLanding = ({ productId, path, texts }: ProductLandingProps) => {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const text = texts[language];
  const langPath = useLangPath();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getPriceData } = useCurrency();
  const { addItem, setItemQuantity } = useCart();
  const { products, refreshed } = useStorefront();
  const [qty, setQty] = useState(1);
  const product = products.find((p) => p.id === productId);
  const missing = !product && refreshed;

  useEffect(() => {
    if (product) trackViewContent({ contentId: product.id, contentName: product.text.en.name, value: product.price });
    // Once per visit, not on every background price refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  // The product was switched off in the admin panel: send ad visitors to the shop.
  useEffect(() => {
    if (missing) navigate(langPath("/products"), { replace: true });
  }, [missing, navigate, langPath]);

  if (!product) return <div className="min-h-screen" />;

  const details = product.text[language];
  const item = {
    productId: product.id,
    name: product.text.ar.name,
    nameEn: product.text.en.name,
    price: product.price,
    image: product.images[0].url,
  };
  const addToCart = () => {
    addItem(item, qty);
    toast({ title: isAr ? `✓ تمت الإضافة (${qty})` : `✓ Added (${qty})`, description: details.name });
  };
  // "Buy now" sets the exact chosen quantity (clicking it twice must not double the cart).
  const buyNow = () => {
    setItemQuantity(item, qty);
    navigate(langPath("/order"));
  };
  const trust = [
    { icon: Truck, label: isAr ? "شحن مجاني" : "Free shipping" },
    { icon: Lock, label: isAr ? "دفع آمن ومشفر" : "Secure payment" },
    { icon: RefreshCw, label: isAr ? "ضمان 30 يوم" : "30-day guarantee" },
  ];
  const faq = [COMMON_FAQ.shipping, COMMON_FAQ.payment, COMMON_FAQ.hairLoss, COMMON_FAQ.returns].map((f) => f[language]);
  const h2 = "text-2xl sm:text-3xl font-black text-gray-900 mb-8 text-center";

  return (
    <div className="min-h-screen bg-white" dir={isAr ? "rtl" : "ltr"}>
      <Seo title={`${text.headline} | ${isAr ? "سفن جرين" : "Seven Green"}`} description={text.subheadline} path={path} noindex />

      <header className="sticky top-0 z-40 bg-white border-b border-gray-100">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <LangLink to="/" className="font-black text-primary text-lg tracking-wide">SEVEN GREEN</LangLink>
          <LangLink to="/products" className="text-sm font-semibold text-gray-600 hover:text-primary">
            {isAr ? "كل المنتجات" : "All products"}
          </LangLink>
        </div>
      </header>

      <section className="bg-gradient-to-b from-primary/5 to-white pt-6 pb-10">
        <div className="container mx-auto px-4 grid lg:grid-cols-2 gap-8 items-center">
          <ProductImageGallery images={product.images} productName={details.name} />
          <div>
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 leading-snug">{text.headline}</h1>
            <p className="mt-3 text-lg text-[#46523F] leading-loose">{text.subheadline}</p>
            <PriceDisplay {...getPriceData(product.price)} className="mt-5 text-4xl font-black text-primary" />

            <div className="mt-5 flex flex-col sm:flex-row gap-3">
              <div className="flex items-center justify-between border border-gray-200 rounded-xl bg-gray-50 h-14 sm:w-36">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={isAr ? "إنقاص الكمية" : "Decrease quantity"} className="w-12 h-full flex items-center justify-center text-gray-600">
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-bold">{qty}</span>
                <button type="button" onClick={() => setQty((q) => q + 1)} aria-label={isAr ? "زيادة الكمية" : "Increase quantity"} className="w-12 h-full flex items-center justify-center text-gray-600">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <Button data-early={`buy:${product.id}`} onClick={buyNow} disabled={!product.inStock} className="flex-1 h-14 rounded-xl text-lg font-extrabold bg-primary hover:bg-primary/90 text-white">
                {product.inStock ? (isAr ? "اشترِ الآن" : "Buy now") : isAr ? "نفدت الكمية" : "Out of stock"}
              </Button>
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#46523F]">
              {trust.map((t) => (
                <li key={t.label} className="flex items-center gap-1.5">
                  <t.icon className="w-4 h-4 text-primary" />
                  {t.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className={h2}>{text.pointsTitle}</h2>
          <ul className="grid sm:grid-cols-2 gap-4">
            {text.points.map((p) => (
              <li key={p.title} className="p-5 rounded-2xl border border-[#E3EADF] bg-[#F6F8F4]">
                <h3 className="font-bold text-gray-900">{p.title}</h3>
                <p className="mt-1.5 text-sm text-[#46523F] leading-relaxed">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {details.howToUse.length > 0 && (
        <section className="py-12 bg-[#F6F8F4]">
          <div className="max-w-2xl mx-auto px-4">
            <h2 className={h2}>{isAr ? "طريقة الاستخدام" : "How to use"}</h2>
            <ol className="space-y-4">
              {details.howToUse.map((step, i) => (
                <li key={step} className="flex gap-4 text-[#46523F] leading-loose">
                  <span className="w-9 h-9 rounded-full bg-primary text-white font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="py-12">
        <div className="max-w-2xl mx-auto px-4">
          <h2 className={h2}>{isAr ? "أسئلة شائعة" : "Common questions"}</h2>
          <FaqList items={faq} openFirst />
          <p className="mt-10 text-center text-lg text-[#46523F]">{text.closing}</p>
          <LangLink to={productPath(product.id)} className="mt-3 block text-center font-semibold text-primary hover:underline">
            {isAr ? "كل تفاصيل المنتج" : "Full product details"}
          </LangLink>
        </div>
      </section>

      <footer className="py-6 pb-28 bg-gray-900 text-gray-300 text-center text-sm">
        <nav className="flex flex-wrap justify-center gap-5 mb-3">
          {["/products", "/original-vs-fake", "/faq"].map((p) => (
            <LangLink key={p} to={p} className="hover:text-white">{navLabel(p, language)}</LangLink>
          ))}
          <LangLink to="/privacy" className="hover:text-white">{isAr ? "سياسة الخصوصية" : "Privacy"}</LangLink>
        </nav>
        <p>© {new Date().getFullYear()} Seven Green</p>
      </footer>

      <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-100 shadow-2xl pb-[env(safe-area-inset-bottom)]">
        <div className="container mx-auto px-3 py-2.5 max-w-2xl flex items-center gap-2">
          <PriceDisplay {...getPriceData(product.price * qty)} className="flex-1 text-lg font-black text-primary" />
          <Button data-early={`add:${product.id}`} variant="outline" onClick={addToCart} disabled={!product.inStock} className="h-11 gap-1.5 rounded-full border-primary text-primary hover:bg-primary hover:text-white text-sm font-semibold px-4">
            <ShoppingCart className="w-4 h-4" />
            {isAr ? "أضف للسلة" : "Add to cart"}
          </Button>
          <Button onClick={buyNow} disabled={!product.inStock} className="h-11 gap-1.5 rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-sm px-5">
            <Zap className="w-4 h-4" />
            {isAr ? "اشترِ الآن" : "Buy now"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProductLanding;
