import type { Language } from "@/hooks/useLanguage";

export const SITE_URL = "https://sevensgreen.com";

/**
 * Readable product addresses. A product that is not listed here (e.g. one just
 * added from the admin panel) simply keeps its database id in the address.
 * vercel.json permanently redirects the old id addresses of these products.
 */
export const PRODUCT_SLUGS: Record<string, string> = {
  "47a281f0-2e17-4e15-831d-df124462c924": "seven-green-soap",
  "6d3e3733-cd60-4b38-b907-a896844f0ed3": "seven-green-shampoo",
};

export const SOAP_ID = "47a281f0-2e17-4e15-831d-df124462c924";
export const SHAMPOO_ID = "6d3e3733-cd60-4b38-b907-a896844f0ed3";

/** "/product/seven-green-soap" (without language prefix). */
export const productPath = (id: string): string => `/product/${PRODUCT_SLUGS[id] ?? id}`;

/** Accepts a slug or a database id from the address and returns the database id. */
export const productIdFromParam = (param: string): string =>
  Object.keys(PRODUCT_SLUGS).find((id) => PRODUCT_SLUGS[id] === param) ?? param;

/** English lives at "/x", Arabic at "/ar/x"; no trailing slash anywhere except "/". */
export const localizedPath = (path: string, language: Language): string => {
  const clean = path === "/" ? "" : path.replace(/\/+$/, "");
  return language === "ar" ? `/ar${clean}` : clean || "/";
};

export const absoluteUrl = (path: string, language: Language): string =>
  `${SITE_URL}${localizedPath(path, language)}`;

/** Language is in the path. Keep other query values intact when switching languages. */
export const languageLink = (pathname: string, search: string, hash: string, language: Language) => {
  const page = pathname.replace(/^\/ar(?=\/|$)/, "") || "/";
  const query = search.slice(1).split("&").filter((part) => part && !/^lang(?:=|$)/.test(part)).join("&");
  return localizedPath(page, language) + (query ? "?" + query : "") + hash;
};
