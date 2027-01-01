import { Link, useLocation } from "react-router-dom";
import { useLanguage, type Language } from "@/hooks/useLanguage";
import { languageLink } from "@/seo/config";

/** Real links (not buttons), so search engines can follow them to the other language. */
const LanguageSwitcher = () => {
  const { language } = useLanguage();
  const { pathname, search, hash } = useLocation();

  const item = (lang: Language, label: string, name: string) => (
    <Link
      to={languageLink(pathname, search, hash, lang)}
      hrefLang={lang}
      lang={lang}
      aria-label={name}
      aria-current={language === lang ? "true" : undefined}
      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold transition-all duration-200 ${
        language === lang ? "bg-white text-primary shadow-sm" : "text-gray-500 hover:text-gray-700"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="flex items-center gap-0.5 bg-gray-100 rounded-full p-0.5">
      {item("ar", "ع", "العربية")}
      {item("en", "EN", "English")}
    </div>
  );
};

export default LanguageSwitcher;
