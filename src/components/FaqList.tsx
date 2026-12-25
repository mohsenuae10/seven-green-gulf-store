import { ChevronDown } from "lucide-react";
import type { QA } from "@/content/pages";

/**
 * Questions and answers as native <details>: the answers are part of the page
 * itself, so they are readable by search and AI engines and work without JS.
 */
const FaqList = ({ items, openFirst = false }: { items: QA[]; openFirst?: boolean }) => (
  <div className="divide-y divide-[#E3EADF] border border-[#E3EADF] rounded-2xl bg-white overflow-hidden">
    {items.map((item, i) => (
      <details key={item.q} className="group" open={openFirst && i === 0}>
        <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 [&::-webkit-details-marker]:hidden">
          <h3 className="text-base font-bold text-gray-900 leading-relaxed">{item.q}</h3>
          <ChevronDown className="w-5 h-5 shrink-0 text-primary transition-transform group-open:rotate-180" />
        </summary>
        <p className="px-5 pb-5 text-[#46523F] leading-loose">{item.a}</p>
      </details>
    ))}
  </div>
);

export default FaqList;
