import { PriceDisplay } from "@/components/PriceDisplay";
import { useCurrency } from "@/hooks/useCurrency";
import { useLanguage } from "@/hooks/useLanguage";

/** "Save 48": the difference from buying the same pieces at their normal single price. */
export const SaveBadge = ({ amount }: { amount: number }) => {
  const { language } = useLanguage();
  const { getPriceData } = useCurrency();
  return (
    <span className="inline-flex items-baseline gap-1 rounded-md bg-[#F3D36B] text-[#3B2E05] text-xs font-extrabold px-2 py-0.5 whitespace-nowrap [&_img]:w-3 [&_img]:h-3 [&_.tabular-nums]:!font-extrabold [&_.opacity-70]:text-[1em]">
      {language === "ar" ? "وفّر" : "Save"} <PriceDisplay {...getPriceData(amount)} />
    </span>
  );
};

/** The normal price, crossed out, next to an offer price. */
export const WasPrice = ({ amount, className = "" }: { amount: number; className?: string }) => {
  const { getPriceData } = useCurrency();
  return (
    <s className={`font-normal text-[#5B6656] ${className}`}>
      <PriceDisplay {...getPriceData(amount)} className="[&_img]:w-3 [&_img]:h-3 [&_img]:opacity-60 [&_.tabular-nums]:line-through [&_.opacity-70]:text-[0.85em]" />
    </s>
  );
};
