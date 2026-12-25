import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FaqList from "@/components/FaqList";
import LangLink from "@/components/LangLink";
import PageBreadcrumb from "@/components/PageBreadcrumb";
import ProductStrip from "@/components/ProductStrip";
import { INFO_PAGES, HOW_TO_STEPS, navLabel, type Block } from "@/content/pages";
import { useLanguage } from "@/hooks/useLanguage";
import Seo from "@/seo/Seo";
import { articleSchema, breadcrumbSchema, faqSchema, howToSchema, storeSchema } from "@/seo/schema";

const Table = ({ head, rows }: NonNullable<Block["table"]>) => (
  <div className="overflow-x-auto border border-[#E3EADF] rounded-2xl bg-white">
    <table className="w-full text-start text-[15px]">
      <thead className="bg-[#E9F0E6] text-[#2A3D25]">
        <tr>
          {head.map((h, i) => (
            <th key={i} scope="col" className="px-4 py-3 text-start font-bold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-[#E3EADF]">
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((cell, i) => (
              <td key={i} className={`px-4 py-3 align-top leading-relaxed ${i === 0 ? "font-semibold text-gray-900" : "text-[#46523F]"}`}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Section = ({ block }: { block: Block }) => (
  <section className="mt-10">
    <h2 className="text-2xl font-extrabold text-gray-900 mb-4">{block.h2}</h2>
    <div className="space-y-4 text-[#46523F] leading-loose">
      {block.p?.map((text) => <p key={text}>{text}</p>)}
      {block.ul && (
        <ul className="space-y-2.5">
          {block.ul.map((text) => (
            <li key={text} className="flex gap-3">
              <span className="mt-3 w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      )}
      {block.ol && (
        <ol className="space-y-3">
          {block.ol.map((text, i) => (
            <li key={text} className="flex gap-4">
              <span className="w-8 h-8 rounded-full bg-primary text-white font-bold flex items-center justify-center shrink-0">
                {i + 1}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      )}
      {block.table && <Table {...block.table} />}
      {block.faq && <FaqList items={block.faq} />}
    </div>
  </section>
);

/** One layout for all information pages; the texts live in src/content/pages.ts. */
const InfoPage = ({ page: key }: { page: keyof typeof INFO_PAGES }) => {
  const { language } = useLanguage();
  const page = INFO_PAGES[key];
  const text = page[language];
  const crumbs = [
    { name: navLabel("/", language), path: "/" },
    { name: text.nav, path: page.path },
  ];
  const faq = text.blocks.flatMap((b) => b.faq ?? []);

  return (
    <>
      <Seo
        title={text.title}
        description={text.description}
        path={page.path}
        type="article"
        jsonLd={[
          articleSchema({ h1: text.h1, description: text.description, path: page.path, updated: page.updated }, language),
          breadcrumbSchema(crumbs, language),
          ...(faq.length ? [faqSchema(faq, language)] : []),
          ...(key === "how-to-use" ? [howToSchema(text.h1, HOW_TO_STEPS[language], language)] : []),
          ...(key === "about" ? [storeSchema()] : []),
        ]}
      />
      <div className="min-h-screen flex flex-col bg-[#F6F8F4]" dir={language === "ar" ? "rtl" : "ltr"}>
        <Header />
        <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6">
          <PageBreadcrumb items={crumbs} />
          <article>
            <h1 className="mt-6 text-3xl md:text-4xl font-black text-gray-900 leading-snug">{text.h1}</h1>
            <div className="mt-4 space-y-4 text-lg text-[#46523F] leading-loose">
              {text.intro.map((p) => <p key={p}>{p}</p>)}
            </div>
            {text.blocks.map((block) => <Section key={block.h2} block={block} />)}
          </article>

          <ProductStrip />

          <nav className="mt-12" aria-label={language === "ar" ? "صفحات ذات صلة" : "Related pages"}>
            <h2 className="text-lg font-bold text-gray-900 mb-3">{language === "ar" ? "اقرأ أيضًا" : "Read next"}</h2>
            <ul className="flex flex-wrap gap-2">
              {page.related.map((path) => (
                <li key={path}>
                  <LangLink
                    to={path}
                    className="inline-block px-4 py-2 rounded-full bg-white border border-[#D3DCCD] text-sm font-semibold text-[#2A3D25] hover:border-primary hover:text-primary"
                  >
                    {navLabel(path, language)}
                  </LangLink>
                </li>
              ))}
            </ul>
          </nav>
          <p className="mt-8 text-sm text-[#5B6656]">
            {language === "ar" ? "آخر تحديث: " : "Last updated: "}
            <time dateTime={page.updated}>
              {new Date(page.updated).toLocaleDateString(language === "ar" ? "ar-u-nu-latn-ca-gregory" : "en-GB", {
                year: "numeric",
                month: "long",
                day: "numeric",
                timeZone: "UTC",
              })}
            </time>
          </p>
        </main>
        <Footer />
      </div>
    </>
  );
};

export default InfoPage;
