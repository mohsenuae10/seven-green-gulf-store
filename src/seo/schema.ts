import type { Language } from "@/hooks/useLanguage";
import { CONTACT_INFO } from "@/config/contact";
import type { StoreProduct } from "@/data/storefront";
import { SHAMPOO_ID, SOAP_ID, SITE_URL, absoluteUrl, productPath } from "./config";

const ORG_ID = `${SITE_URL}/#store`;

/** The shop itself. Only facts we can stand behind: no ratings, no certificates, no street address. */
export const storeSchema = () => ({
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  "@id": ORG_ID,
  name: "Seven Green",
  alternateName: ["سفن جرين", "سيفن جرين", "SEVENGREEN", "七绿", "Sevens Green"],
  url: SITE_URL,
  description: "Seven Green official store – متجر سفن جرين الرسمي",
  logo: `${SITE_URL}/images/seven-green-icon.png`,
  email: CONTACT_INFO.email,
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    email: CONTACT_INFO.email,
    availableLanguage: ["ar", "en"],
  },
});

export const websiteSchema = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: "Seven Green",
  alternateName: ["سفن جرين", "sevensgreen.com"],
  url: `${SITE_URL}/`,
  inLanguage: ["en", "ar"],
  publisher: { "@id": ORG_ID },
});

export const breadcrumbSchema = (items: { name: string; path: string }[], language: Language) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: absoluteUrl(item.path, language),
  })),
});

/** Must only be used for questions that are visible on the same page. */
export const faqSchema = (faq: { q: string; a: string }[], language: Language) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: language,
  mainEntity: faq.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
});

export const productSchema = (p: StoreProduct, language: Language) => {
  const text = p.text[language];
  const url = absoluteUrl(productPath(p.id), language);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${SITE_URL}${productPath(p.id)}#product`,
    name: text.name,
    description: text.description,
    image: p.images.map((i) => i.url),
    url,
    sku: productPath(p.id).replace("/product/", ""),
    brand: { "@type": "Brand", name: "Seven Green", alternateName: ["SEVENGREEN", "七绿", "سفن جرين"] },
    // Google Product Taxonomy: Hair Care > Shampoo & Conditioner > Shampoo.
    ...([SOAP_ID, SHAMPOO_ID].includes(p.id) && {
      category: {
        "@type": "CategoryCode",
        inCodeSet: "https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt",
        codeValue: "543615",
      },
    }),
    ...(text.specs.length > 0 && {
      additionalProperty: text.specs.map((s) => ({ "@type": "PropertyValue", name: s.label, value: s.value })),
    }),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "SAR",
      price: p.price.toFixed(2),
      availability: `https://schema.org/${p.inStock ? "InStock" : "OutOfStock"}`,
      itemCondition: "https://schema.org/NewCondition",
      // Matches the Saudi shipping and return terms in COMMON_FAQ.
      // The estimate is transit after dispatch, not warehouse handling.
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "SA" },
        shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "SAR" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 5, unitCode: "DAY" },
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "SA",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 30,
      },
      seller: { "@type": "OnlineStore", "@id": ORG_ID, name: "Seven Green", url: SITE_URL },
    },
  };
};

export const itemListSchema = (products: StoreProduct[], language: Language) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: products.map((p, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: p.text[language].name,
    url: absoluteUrl(productPath(p.id), language),
  })),
});

export const howToSchema = (name: string, steps: string[], language: Language) => ({
  "@context": "https://schema.org",
  "@type": "HowTo",
  inLanguage: language,
  name,
  step: steps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text })),
});

export const articleSchema = (
  page: { h1: string; description: string; path: string; updated: string },
  language: Language,
) => ({
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": absoluteUrl(page.path, language),
  url: absoluteUrl(page.path, language),
  name: page.h1,
  description: page.description,
  inLanguage: language,
  dateModified: page.updated,
  isPartOf: { "@id": `${SITE_URL}/#website` },
  publisher: { "@id": ORG_ID },
});
