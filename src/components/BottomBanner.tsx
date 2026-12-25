import { useEffect, useRef, useState } from "react";
import LangLink from "@/components/LangLink";
import { useStorefront } from "@/data/storefront";
import { useLanguage } from "@/hooks/useLanguage";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { isYouTubeUrl } from "@/lib/youtube";
import { YouTubeBackground } from "@/components/YouTubeBackground";

interface BottomBannerData {
  image: string;
  videoUrl: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  buttonTextAr: string;
  buttonTextEn: string;
  buttonLink: string;
  bgColor: string;
}

const DEFAULT: BottomBannerData = {
  image: "", videoUrl: "",
  titleAr: "🌿 شحن مجاني لجميع الدول",
  titleEn: "🌿 Free Worldwide Shipping",
  subtitleAr: "اطلب الآن واستلم طلبك أينما كنت",
  subtitleEn: "Order now and receive it wherever you are",
  buttonTextAr: "تسوق الآن",
  buttonTextEn: "Shop Now",
  buttonLink: "/products",
  bgColor: "#4f7942",
};

const BottomBanner = () => {
  const { language } = useLanguage();
  const { sections } = useStorefront();
  const d: BottomBannerData = { ...DEFAULT, ...(sections.homepage_bottom_banner ?? {}) };

  // The background video is heavy and far down the page: load it only when the
  // visitor gets close to it, so it never slows down the first screen.
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current || !("IntersectionObserver" in window)) { setNear(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "300px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const title    = language === 'ar' ? d.titleAr    : d.titleEn;
  const subtitle = language === 'ar' ? d.subtitleAr : d.subtitleEn;
  const btnText  = language === 'ar' ? d.buttonTextAr : d.buttonTextEn;
  const ChevronIcon = language === 'ar' ? ChevronLeft : ChevronRight;

  return (
    <section ref={ref} className="relative py-16 overflow-hidden" style={{ backgroundColor: d.bgColor }}>
      {/* Background */}
      {d.videoUrl && !near ? null : d.videoUrl && isYouTubeUrl(d.videoUrl) ? (
        <YouTubeBackground url={d.videoUrl} />
      ) : d.videoUrl ? (
        <video autoPlay muted loop playsInline
          className="absolute inset-0 w-full h-full object-cover">
          <source src={d.videoUrl} />
        </video>
      ) : d.image ? (
        <img src={d.image} className="absolute inset-0 w-full h-full object-cover" alt="" />
      ) : (
        <div className="absolute inset-0" style={{ backgroundColor: d.bgColor }} />
      )}

      {/* Overlay */}
      <div className="absolute inset-0 bg-black/30" />

      {/* Decorative circles */}
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full" />
      <div className="absolute -bottom-10 -left-10 w-56 h-56 bg-white/5 rounded-full" />

      {/* Content */}
      <div className="container mx-auto px-4 text-center relative z-10 text-white">
        <h2 className="text-2xl md:text-4xl font-black mb-3">{title}</h2>
        <p className="text-white/85 text-base md:text-lg mb-8 max-w-xl mx-auto">{subtitle}</p>
        <LangLink to={d.buttonLink || "/products"}>
          <Button
            size="lg"
            className="bg-white text-primary hover:bg-white/90 font-bold rounded-full px-10 shadow-lg text-base gap-2"
          >
            {btnText}
            <ChevronIcon className="w-4 h-4" />
          </Button>
        </LangLink>
      </div>
    </section>
  );
};

export default BottomBanner;
