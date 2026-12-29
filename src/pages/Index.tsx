import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import MobileNav from "@/components/MobileNav";
import Footer from "@/components/Footer";
import HomeBanner from "@/components/HomeBanner";
import BottomBanner from "@/components/BottomBanner";
import FaqList from "@/components/FaqList";
import LangLink from "@/components/LangLink";
import OffersSection from "@/components/offers/OffersSection";
import ProductCard from "@/components/ProductCard";
import { useLanguage, useLangPath } from "@/hooks/useLanguage";
import { HOME, homeFaq, navLabel } from "@/content/pages";
import { useStorefront } from "@/data/storefront";
import Seo from "@/seo/Seo";
import { faqSchema, itemListSchema, storeSchema, websiteSchema } from "@/seo/schema";
import { ChevronRight, ChevronLeft, ShoppingBag, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useCurrency } from "@/hooks/useCurrency";
import { PriceDisplay } from "@/components/PriceDisplay";

const Index = () => {
  const { language } = useLanguage();
  const langPath = useLangPath();
  const navigate = useNavigate();
  const { totalItems, totalPrice } = useCart();
  const { getPriceData } = useCurrency();
  const { products, loading } = useStorefront();
  const text = HOME[language];
  const faq = homeFaq(language);

  const ChevronIcon = language === 'ar' ? ChevronLeft : ChevronRight;

  const highlights = [
    { emoji: "🌿", ar: "مستخلصات نباتية",     en: "Plant extracts" },
    { emoji: "💧", ar: "تنظيف منعش للفروة",   en: "Fresh, clean scalp" },
    { emoji: "🚚", ar: "شحن مجاني",           en: "Free shipping" },
    { emoji: "🔒", ar: "دفع آمن بالبطاقة وآبل باي", en: "Secure card & Apple Pay" },
  ];

  return (
    <>
      <Seo
        title={text.title}
        description={text.description}
        path="/"
        jsonLd={[storeSchema(), websiteSchema(), itemListSchema(products, language), faqSchema(faq, language)]}
      />

      {/* Fixed animated bottom checkout bar */}
      {totalItems > 0 && (
      <div className="fixed bottom-0 left-0 right-0 z-50 animate-in slide-in-from-bottom duration-500">
        <div className="bg-gradient-to-r from-green-700 to-green-500 shadow-2xl">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-white">
              <div className="relative">
                <ShoppingBag className="w-6 h-6" />
                <span className="absolute -top-1.5 -right-1.5 bg-white text-green-700 text-xs font-black rounded-full w-4 h-4 flex items-center justify-center leading-none">
                  {totalItems}
                </span>
              </div>
              <div className={language === 'ar' ? 'text-right' : 'text-left'}>
                <p className="text-xs font-medium opacity-90">
                  {language === 'ar' ? `${totalItems} منتج في السلة` : `${totalItems} item${totalItems > 1 ? 's' : ''} in cart`}
                </p>
                <p className="text-sm">
                  <PriceDisplay {...getPriceData(totalPrice)} />
                </p>
              </div>
            </div>
            {/* Snake running-light border button */}
            <div
              className="relative p-[2px] rounded-full overflow-hidden flex-shrink-0"
              style={{ background: '#166534' }}
            >
              {/* Rotating light segment — creates the "snake" border effect */}
              <div
                className="absolute animate-spin"
                style={{
                  inset: '-6px',
                  background: 'conic-gradient(from 0deg, transparent 0%, rgba(255,255,255,0.95) 18%, transparent 36%)',
                  animationDuration: '1.6s',
                }}
              />
              <button
                onClick={() => navigate(langPath('/order'))}
                className="relative z-10 flex items-center gap-2 bg-white text-green-700 font-black text-sm px-5 py-2.5 rounded-full whitespace-nowrap active:scale-95 transition-transform duration-150"
              >
                {language === 'ar' ? 'اتمام الشراء' : 'Complete Purchase'}
                <span className="text-base">{language === 'ar' ? '←' : '→'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      )}

      <div className={`min-h-screen flex flex-col bg-white transition-all duration-500 ${totalItems > 0 ? 'pb-16' : ''}`}>
        <Header />
        <MobileNav />

        <main className="flex-1">

          {/* ── 1. Banner ── */}
          <HomeBanner />

          {/* ── 2. Highlights Strip ── */}
          <section className="bg-primary/5 border-b border-primary/10">
            <div className="container mx-auto px-4">
              <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-primary/10 rtl:divide-x-reverse">
                {highlights.map((h, i) => (
                  <div key={i} className="flex items-center justify-center gap-2.5 py-4 px-3">
                    <span className="text-xl leading-none">{h.emoji}</span>
                    <span className="text-sm font-semibold text-primary">
                      {language === 'ar' ? h.ar : h.en}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── 3. Products Grid ── */}
          <section className="py-14 bg-gray-50">
            <div className="container mx-auto px-4">

              {/* Section header */}
              <div className="flex items-end justify-between gap-4 mb-8">
                <div className={language === 'ar' ? 'text-right' : 'text-left'}>
                  <p className="text-primary text-sm font-semibold tracking-widest uppercase mb-1">
                    {language === 'ar' ? 'تشكيلتنا' : 'Our Collection'}
                  </p>
                  <h2 className="text-3xl md:text-4xl font-black text-gray-900">
                    {language === 'ar' ? 'منتجات سفن جرين' : 'Seven Green Products'}
                  </h2>
                </div>
                <LangLink to="/products">
                  <Button variant="outline" className="rounded-full gap-1.5 border-primary/30 hover:border-primary text-primary">
                    {language === 'ar' ? 'عرض الكل' : 'View All'}
                    <ChevronIcon className="w-4 h-4" />
                  </Button>
                </LangLink>
              </div>

              {/* Skeleton loading */}
              {loading && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="bg-white rounded-2xl overflow-hidden animate-pulse">
                      <div className="aspect-square bg-gray-200" />
                      <div className="p-4 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4" />
                        <div className="h-3 bg-gray-200 rounded w-full" />
                        <div className="h-8 bg-gray-200 rounded-full w-full mt-3" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Empty state */}
              {!loading && products.length === 0 && (
                <div className="text-center py-24 text-gray-400">
                  <Leaf className="w-16 h-16 mx-auto mb-4 opacity-20" />
                  <p className="text-lg font-medium">
                    {language === 'ar' ? 'لا توجد منتجات حالياً' : 'No products available'}
                  </p>
                  <p className="text-sm mt-1">
                    {language === 'ar' ? 'يمكنك إضافة منتجات من لوحة التحكم' : 'Add products from the admin panel'}
                  </p>
                </div>
              )}

              {/* Products grid */}
              {!loading && products.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                  {products.map(p => (
                    <ProductCard
                      key={p.id}
                      id={p.id}
                      name={p.text.ar.name}
                      nameEn={p.text.en.name}
                      price={p.price}
                      image={p.images[0].url}
                      description={p.text[language].description.split("\n")[0]}
                      stockQuantity={p.stock ?? undefined}
                    />
                  ))}
                </div>
              )}

              <div className="mt-12">
                <OffersSection />
              </div>
            </div>
          </section>

          {/* ── 4. What the product is, in plain words ── */}
          <section className="py-14 bg-white">
            <div className="max-w-3xl mx-auto px-4">
              <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-4">{text.aboutTitle}</h2>
              <div className="space-y-4 text-[#46523F] leading-loose">
                {text.about.map((p) => <p key={p}>{p}</p>)}
              </div>

              <h2 className="mt-10 mb-4 text-xl font-extrabold text-gray-900">{text.guides}</h2>
              <ul className="flex flex-wrap gap-2">
                {["/how-to-use", "/original-vs-fake", "/ingredients", "/compare", "/reviews"].map((path) => (
                  <li key={path}>
                    <LangLink
                      to={path}
                      className="inline-block px-4 py-2 rounded-full bg-[#F6F8F4] border border-[#D3DCCD] text-sm font-semibold text-[#2A3D25] hover:border-primary hover:text-primary"
                    >
                      {navLabel(path, language)}
                    </LangLink>
                  </li>
                ))}
              </ul>

              <h2 className="mt-12 mb-4 text-2xl font-black text-gray-900">{text.faqTitle}</h2>
              <FaqList items={faq} />
            </div>
          </section>

          {/* ── 5. Bottom Banner (from admin) ── */}
          <BottomBanner />

        </main>

        <Footer />
      </div>
    </>
  );
};

export default Index;
