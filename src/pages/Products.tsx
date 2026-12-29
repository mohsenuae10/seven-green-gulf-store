import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileNav from "@/components/MobileNav";
import ProductCard from "@/components/ProductCard";
import MiniCartBar from "@/components/MiniCartBar";
import OffersSection from "@/components/offers/OffersSection";
import PageBreadcrumb from "@/components/PageBreadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { PRODUCTS_PAGE, navLabel } from "@/content/pages";
import { useStorefront } from "@/data/storefront";
import { useLanguage } from "@/hooks/useLanguage";
import Seo from "@/seo/Seo";
import { breadcrumbSchema, itemListSchema } from "@/seo/schema";
import { Package } from "lucide-react";

const Products = () => {
  const { language } = useLanguage();
  const { products, loading } = useStorefront();
  const text = PRODUCTS_PAGE[language];
  const crumbs = [
    { name: navLabel("/", language), path: "/" },
    { name: navLabel("/products", language), path: "/products" },
  ];

  return (
    <>
      <Seo
        title={text.title}
        description={text.description}
        path="/products"
        jsonLd={[breadcrumbSchema(crumbs, language), itemListSchema(products, language)]}
      />

      <div className="min-h-screen bg-gray-50">
        <Header />
        <MobileNav />

        <main className="container mx-auto px-4 py-6 max-w-6xl">
          <PageBreadcrumb items={crumbs} />
          <div className="mt-6 mb-8">
            <h1 className="text-3xl font-black text-gray-900 mb-2">{text.h1}</h1>
            <p className="text-gray-600">{text.intro}</p>
          </div>

          {/* Loading */}
          {loading && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl overflow-hidden">
                  <Skeleton className="aspect-square w-full" />
                  <div className="p-4 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-8 w-full mt-2" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty */}
          {!loading && products.length === 0 && (
            <div className="text-center py-24 text-gray-500">
              <Package className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p className="text-lg">{language === "ar" ? "لا توجد منتجات حالياً" : "No products available"}</p>
            </div>
          )}

          {/* Products grid */}
          {products.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((p) => (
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

          <div className="mt-10">
            <OffersSection />
          </div>
        </main>

        <Footer />
        <MiniCartBar />
      </div>
    </>
  );
};

export default Products;
