import { Home, ShoppingBag } from "lucide-react";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import LangLink from "@/components/LangLink";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";
import Seo from "@/seo/Seo";

const NotFound = () => {
  const { language } = useLanguage();
  const isAr = language === "ar";

  return (
    <div className="min-h-screen flex flex-col" dir={isAr ? "rtl" : "ltr"}>
      <Seo
        title={isAr ? "الصفحة غير موجودة | سفن جرين" : "Page not found | Seven Green"}
        description={isAr ? "الصفحة التي تبحث عنها غير موجودة." : "The page you are looking for does not exist."}
        path="/404"
        noindex
      />
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-20 text-center">
        <div className="max-w-md">
          <p className="text-7xl font-black text-primary/25" aria-hidden="true">404</p>
          <h1 className="mt-4 text-2xl font-extrabold text-gray-900">{isAr ? "الصفحة غير موجودة" : "Page not found"}</h1>
          <p className="mt-3 text-[#46523F] leading-relaxed">
            {isAr ? "ربما تغير عنوانها أو كُتب الرابط بشكل خاطئ." : "Its address may have changed, or the link was typed incorrectly."}
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="gap-2">
              <LangLink to="/products">
                <ShoppingBag className="w-5 h-5" />
                {isAr ? "تصفح المنتجات" : "Browse products"}
              </LangLink>
            </Button>
            <Button asChild variant="outline" size="lg" className="gap-2">
              <LangLink to="/">
                <Home className="w-5 h-5" />
                {isAr ? "الصفحة الرئيسية" : "Home page"}
              </LangLink>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
