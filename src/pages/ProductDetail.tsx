import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Lock, Minus, Package, Plus, RefreshCw, ShoppingCart, Truck, Zap } from "lucide-react";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import LangLink from "@/components/LangLink";
import PageBreadcrumb from "@/components/PageBreadcrumb";
import { PriceDisplay } from "@/components/PriceDisplay";
import ProductContent from "@/components/product/ProductContent";
import { ProductImageGallery } from "@/components/product/ProductImageGallery";
import { ProductInfo } from "@/components/product/ProductInfo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { COMMON_FAQ, navLabel } from "@/content/pages";
import { useStorefront } from "@/data/storefront";
import { useCurrency } from "@/hooks/useCurrency";
import { useLangPath, useLanguage } from "@/hooks/useLanguage";
import { useOfferChoice } from "@/hooks/useOfferChoice";
import { useToast } from "@/hooks/use-toast";
import { imageProps } from "@/lib/image";
import { trackViewContent } from "@/lib/metaPixel";
import Seo from "@/seo/Seo";
import { SHAMPOO_ID, SOAP_ID, SITE_URL, productIdFromParam, productPath } from "@/seo/config";
import { breadcrumbSchema, faqSchema, productSchema } from "@/seo/schema";

/** Search results show about 155 characters: cut at a word, never mid-word. */
const summary = (text: string, max = 155) => {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  return `${line.slice(0, line.lastIndexOf(" ", max - 1))}…`;
};

/** Search copy only. The product name, specification and price stay in the catalogue. */
const searchCopy: Partial<Record<string, Record<"ar" | "en", { title: string; description: string }>>> = {
  [SOAP_ID]: {
    ar: {
      title: "صابونة سفن جرين الأصلية للشعر | شامبو صلب بالأعشاب",
      description: "تسوّق صابونة سفن جرين الأصلية للشعر من المتجر الرسمي. تعرّف على شكل الصابونة المثلثة وعبوتها وطريقة استخدامها، وقارن سعر القطعة بعروض الكميات.",
    },
    en: {
      title: "Seven Green Soap for Hair | Original Herbal Shampoo Bar",
      description: "Shop the original Seven Green shampoo bar at the official store. See the green triangular soap, check the packaging and compare single and bundle prices.",
    },
  },
  [SHAMPOO_ID]: {
    ar: {
      title: "شامبو سفن جرين السائل 500 مل | السعر وطريقة الاستخدام",
      description: "تسوّق شامبو سفن جرين السائل في عبوة 500 مل بمضخة من المتجر الرسمي. تعرّف على المكونات وطريقة الاستخدام وقارن بين الشامبو السائل والصابونة الصلبة.",
    },
    en: {
      title: "Seven Green Liquid Shampoo 500 ml | Price and How to Use",
      description: "Shop Seven Green liquid shampoo in the 500 ml pump bottle at the official store. Check the ingredients and directions, and compare it with the shampoo bar.",
    },
  },
};

const ProductDetail = () => {
  const { id: param = "" } = useParams<{ id: string }>();
  const id = productIdFromParam(param);
  const { language } = useLanguage();
  const isAr = language === "ar";
  const langPath = useLangPath();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getPriceData } = useCurrency();
  const { products, loading, refreshed } = useStorefront();

  const product = products.find((p) => p.id === id);
  const choice = useOfferChoice(product);
  const { qty, setQty } = choice;

  useEffect(() => {
    if (!product) return;
    trackViewContent({ contentId: product.id, contentName: product.text.ar.name, value: product.price });
    // Once per product, not on every background price refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (!product) {
    const searching = loading || !refreshed;
    return (
      <div className="min-h-screen flex flex-col bg-gray-50" dir={isAr ? "rtl" : "ltr"}>
        <Seo
          title={isAr ? "المنتج غير متوفر | سفن جرين" : "Product not available | Seven Green"}
          description={isAr ? "هذا المنتج غير متوفر حاليًا." : "This product is not available."}
          path={`/product/${param}`}
          noindex
        />
        <Header />
        <main className="flex-1 container mx-auto px-4 py-10">
          {searching ? (
            <div className="grid lg:grid-cols-2 gap-8">
              <Skeleton className="aspect-square rounded-xl" />
              <div className="space-y-4">
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-10 w-1/3" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center py-24 text-gray-600">
              <Package className="w-16 h-16 mb-4 opacity-30" />
              <h1 className="text-lg font-bold">{isAr ? "المنتج غير متوفر" : "Product not available"}</h1>
              <LangLink to="/products" className="mt-4 text-primary font-semibold hover:underline">
                {isAr ? "تصفح كل المنتجات" : "See all products"}
              </LangLink>
            </div>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  const text = product.text[language];
  const copy = searchCopy[product.id]?.[language];
  const path = productPath(product.id);
  const image = product.images[0].url;
  const crumbs = [
    { name: navLabel("/", language), path: "/" },
    { name: navLabel("/products", language), path: "/products" },
    { name: text.name, path },
  ];
  // Delivery and payment questions are the last thing buyers want to know: always shown.
  const faq = [...text.faq, ...[COMMON_FAQ.shipping, COMMON_FAQ.payment, COMMON_FAQ.returns].map((f) => f[language])];

  const addToCart = () => {
    choice.addToCart();
    toast({ title: isAr ? `تمت الإضافة ✓ (${qty})` : `Added to cart ✓ (${qty})`, description: text.name });
  };
  const buyNow = () => {
    choice.putInCart();
    navigate(langPath("/order"));
  };

  return (
    <>
      <Seo
        title={copy?.title ?? (isAr ? `${text.name} | السعر والمواصفات وشحن مجاني` : `${text.name} | Price, Details & Free Shipping`)}
        description={copy?.description ?? summary(text.description)}
        path={path}
        type="product"
        image={image.startsWith("http") ? image : `${SITE_URL}${image}`}
        extraMeta={[
          { property: "product:price:amount", content: String(product.price) },
          { property: "product:price:currency", content: "SAR" },
          { property: "product:availability", content: product.inStock ? "in stock" : "out of stock" },
        ]}
        jsonLd={[productSchema(product, language), breadcrumbSchema(crumbs, language), faqSchema(faq, language)]}
      />

      <div className="min-h-screen flex flex-col bg-white" dir={isAr ? "rtl" : "ltr"}>
        <Header />
        <main className="flex-1">
          <div className="container mx-auto px-4 py-4">
            <PageBreadcrumb items={crumbs} />
          </div>

          <section className="container mx-auto px-4 py-4">
            <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
              <ProductImageGallery key={product.id} images={product.images} productName={text.name} />
              <ProductInfo
                key={`info-${product.id}`}
                product={product}
                choice={choice}
                onAddToCart={addToCart}
                onBuyNow={buyNow}
              />
            </div>
          </section>

          <section className="container mx-auto px-4 py-6 border-t">
            <ul className="grid grid-cols-3 gap-3 max-w-3xl mx-auto text-center">
              {[
                { icon: Truck, ar: "شحن مجاني", en: "Free shipping" },
                { icon: Lock, ar: "دفع آمن ومشفر", en: "Secure payment" },
                { icon: RefreshCw, ar: "ضمان استرجاع خلال 30 يومًا", en: "30-day return guarantee" },
              ].map((b) => (
                <li key={b.en} className="p-3">
                  <b.icon className="w-7 h-7 mx-auto mb-2 text-primary" />
                  <span className="font-semibold text-sm">{isAr ? b.ar : b.en}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="max-w-3xl mx-auto px-4 py-10">
            <ProductContent text={{ ...text, faq }} />

            <nav className="mt-12" aria-label={isAr ? "أدلة المنتج" : "Product guides"}>
              <h2 className="text-lg font-bold text-gray-900 mb-3">{isAr ? "اقرأ أيضًا" : "Read next"}</h2>
              <ul className="flex flex-wrap gap-2">
                {["/how-to-use", "/original-vs-fake", "/ingredients", "/benefits", "/compare"].map((p) => (
                  <li key={p}>
                    <LangLink
                      to={p}
                      className="inline-block px-4 py-2 rounded-full bg-[#F6F8F4] border border-[#D3DCCD] text-sm font-semibold text-[#2A3D25] hover:border-primary hover:text-primary"
                    >
                      {navLabel(p, language)}
                    </LangLink>
                  </li>
                ))}
              </ul>
            </nav>

            {product.contentImages.length > 0 && (
              <section className="mt-12 space-y-4">
                {product.contentImages.map((url, i) => (
                  <img
                    key={url}
                    {...imageProps(url, [640, 828], "(max-width: 768px) 100vw, 736px")}
                    alt={isAr ? `${text.name} – صورة توضيحية ${i + 1}` : `${text.name} – detail image ${i + 1}`}
                    className="w-full h-auto rounded-2xl"
                    loading="lazy"
                    onError={(e) => {
                      if (e.currentTarget.srcset) {
                        e.currentTarget.removeAttribute("srcset");
                        e.currentTarget.src = url;
                      } else {
                        e.currentTarget.style.display = "none";
                      }
                    }}
                  />
                ))}
              </section>
            )}
          </div>
        </main>

        <Footer />
        {/* Room for the fixed purchase bar */}
        <div className="h-20 bg-secondary" />
      </div>

      {/* ── Fixed purchase bar ── */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-100 shadow-2xl pb-[env(safe-area-inset-bottom)]" dir={isAr ? "rtl" : "ltr"}>
        <div className="container mx-auto px-3 py-2.5 max-w-2xl flex items-center gap-2">
          <div className="hidden min-[420px]:flex items-center border border-gray-200 rounded-full overflow-hidden bg-gray-50 shrink-0">
            <button
              type="button"
              onClick={() => setQty(Math.max(1, qty - 1))}
              aria-label={isAr ? "إنقاص الكمية" : "Decrease quantity"}
              className="w-10 h-11 flex items-center justify-center hover:bg-gray-100 text-gray-600"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-7 text-center text-sm font-bold text-gray-900">{qty}</span>
            <button
              type="button"
              onClick={() => setQty(Math.min(product.stock ?? 99, qty + 1))}
              aria-label={isAr ? "زيادة الكمية" : "Increase quantity"}
              className="w-10 h-11 flex items-center justify-center hover:bg-gray-100 text-gray-600"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <Button
            variant="outline"
            className="flex-1 h-11 gap-1.5 rounded-full border-primary text-primary hover:bg-primary hover:text-white text-sm font-semibold"
            data-early={`add:${product.id}`}
            onClick={addToCart}
            disabled={!product.inStock}
          >
            <ShoppingCart className="w-4 h-4" />
            {isAr ? "أضف للسلة" : "Add to cart"}
          </Button>
          <Button
            className="flex-1 h-11 gap-1.5 rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-sm"
            data-early={`buy:${product.id}`}
            onClick={buyNow}
            disabled={!product.inStock}
          >
            <Zap className="w-4 h-4" />
            {isAr ? "اشترِ الآن" : "Buy now"}
            <span className="ms-1">
              <PriceDisplay {...getPriceData(choice.total)} className="[&_img]:brightness-0 [&_img]:invert" />
            </span>
          </Button>
        </div>
      </div>
    </>
  );
};

export default ProductDetail;
