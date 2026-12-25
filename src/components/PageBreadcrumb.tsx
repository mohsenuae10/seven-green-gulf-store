import { ChevronLeft, ChevronRight } from "lucide-react";
import LangLink from "@/components/LangLink";
import { useLanguage } from "@/hooks/useLanguage";

/** The last item is the current page and is not a link. */
const PageBreadcrumb = ({ items }: { items: { name: string; path: string }[] }) => {
  const { language } = useLanguage();
  const Chevron = language === "ar" ? ChevronLeft : ChevronRight;
  return (
    <nav aria-label={language === "ar" ? "مسار الصفحة" : "Breadcrumb"}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[#5B6656]">
        {items.map((item, i) => (
          <li key={item.path} className="flex items-center gap-1.5 min-w-0">
            {i > 0 && <Chevron className="w-3.5 h-3.5 shrink-0" />}
            {i < items.length - 1 ? (
              <LangLink to={item.path} className="hover:text-primary hover:underline">
                {item.name}
              </LangLink>
            ) : (
              <span aria-current="page" className="text-gray-900 truncate max-w-[220px]">
                {item.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
};

export default PageBreadcrumb;
