import { Helmet } from "react-helmet";
import { useLanguage } from "@/hooks/useLanguage";
import { SITE_URL, absoluteUrl } from "./config";

interface SeoProps {
  title: string;
  description: string;
  /** Page path without the language prefix, e.g. "/about". */
  path: string;
  image?: string;
  type?: "website" | "article" | "product";
  /** Pages that must not appear in search results (checkout, admin...). */
  noindex?: boolean;
  /** schema.org objects for this page. */
  jsonLd?: object[];
  extraMeta?: { property?: string; name?: string; content: string }[];
}

// "<" must not appear raw inside a <script> tag.
const toJson = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

/**
 * The only place that writes a page's title, description, canonical address,
 * language versions and structured data. react-helmet ignores tags wrapped in
 * a Fragment, so everything is passed as plain props here.
 */
const Seo = ({ title, description, path, image, type = "website", noindex, jsonLd = [], extraMeta = [] }: SeoProps) => {
  const { language } = useLanguage();
  const url = absoluteUrl(path, language);
  const img = image ?? `${SITE_URL}/og-image.png`;

  const meta = [
    { name: "description", content: description },
    {
      name: "robots",
      content: noindex
        ? "noindex, follow"
        : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1",
    },
    ...(noindex
      ? []
      : [
          { property: "og:type", content: type },
          { property: "og:site_name", content: language === "ar" ? "متجر سفن جرين" : "Seven Green" },
          { property: "og:locale", content: language === "ar" ? "ar_SA" : "en_US" },
          { property: "og:locale:alternate", content: language === "ar" ? "en_US" : "ar_SA" },
          { property: "og:title", content: title },
          { property: "og:description", content: description },
          { property: "og:url", content: url },
          { property: "og:image", content: img },
          { name: "twitter:card", content: "summary_large_image" },
          { name: "twitter:title", content: title },
          { name: "twitter:description", content: description },
          { name: "twitter:image", content: img },
        ]),
    ...extraMeta,
  ];

  const link = noindex
    ? []
    : [
        { rel: "canonical", href: url },
        { rel: "alternate", hreflang: "en", href: absoluteUrl(path, "en") },
        { rel: "alternate", hreflang: "ar", href: absoluteUrl(path, "ar") },
        { rel: "alternate", hreflang: "x-default", href: absoluteUrl(path, "en") },
      ];

  return (
    <Helmet
      title={title}
      meta={meta as any}
      link={link as any}
      script={jsonLd.map((data) => ({ type: "application/ld+json", innerHTML: toJson(data) }))}
    />
  );
};

export default Seo;
