import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Language } from "@/hooks/useLanguage";
import { OFFERS_SECTION } from "../../supabase/functions/_shared/offers";

/**
 * Everything the public pages show (products, photos, texts, banners, theme),
 * loaded together once. The same function runs at build time: its result is
 * written into the static pages, so visitors and search/AI engines see real
 * content immediately, and the browser then refreshes it (live price/stock).
 */

export interface ProductTexts {
  name: string;
  description: string;
  features: string[];
  ingredients: { name: string; benefit: string }[];
  specs: { label: string; value: string }[];
  howToUse: string[];
  faq: { q: string; a: string }[];
}

export interface StoreProduct {
  id: string;
  price: number;
  updatedAt: string | null;
  stock: number | null;
  inStock: boolean;
  /** Main photo first. */
  images: { id: string; url: string }[];
  contentImages: string[];
  text: Record<Language, ProductTexts>;
}

export interface Storefront {
  products: StoreProduct[];
  /** site_content rows used by the public pages, by section name. */
  sections: Record<string, any>;
}

const FALLBACK_IMAGE = "/images/sevengreen-logo.webp";
const PUBLIC_SECTIONS = ["homepage_banner", "homepage_bottom_banner", "store_theme", OFFERS_SECTION];

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const list = <T,>(v: unknown, map: (item: any) => T | null): T[] =>
  Array.isArray(v) ? v.map(map).filter((x): x is T => x !== null) : [];

const readLists = (c: any) => ({
  features: list(c?.features, (f) => str(f) || null),
  ingredients: list(c?.ingredients, (i) => (str(i?.name) ? { name: str(i.name), benefit: str(i.benefit) } : null)),
  specs: list(c?.specs, (s) => (str(s?.label) && str(s?.value) ? { label: str(s.label), value: str(s.value) } : null)),
  howToUse: list(c?.howToUse, (s) => str(s) || null),
  faq: list(c?.faq, (f) => (str(f?.q) && str(f?.a) ? { q: str(f.q), a: str(f.a) } : null)),
});

export const fetchStorefront = async (): Promise<Storefront> => {
  const [productsRes, imagesRes, contentRes] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, description, price, stock_quantity, image_url, updated_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabase.from("product_images").select("id, product_id, image_url, is_primary, display_order").order("display_order"),
    supabase.from("site_content").select("section, content"),
  ]);
  const error = productsRes.error || imagesRes.error || contentRes.error;
  if (error) throw error;

  const rows = Object.fromEntries((contentRes.data ?? []).map((r) => [r.section, r.content as any]));
  const products = (productsRes.data ?? []).map((p): StoreProduct => {
    const c = rows[`product_${p.id}`] ?? {};
    const images = (imagesRes.data ?? [])
      .filter((i) => i.product_id === p.id)
      .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
      .map((i) => ({ id: i.id, url: i.image_url }));
    return {
      id: p.id,
      price: Number(p.price),
      updatedAt: p.updated_at,
      stock: p.stock_quantity,
      inStock: p.stock_quantity === null || p.stock_quantity > 0,
      images: images.length ? images : [{ id: "main", url: p.image_url || FALLBACK_IMAGE }],
      contentImages: list(c.contentImages, (u) => str(u) || null),
      text: {
        ar: { name: p.name, description: str(p.description), ...readLists(c) },
        // Lists written only in Arabic are not shown on the English page.
        en: { name: str(c.nameEn) || p.name, description: str(c.descriptionEn) || str(p.description), ...readLists(c.en) },
      },
    };
  });

  return {
    products,
    sections: Object.fromEntries(PUBLIC_SECTIONS.filter((s) => rows[s]).map((s) => [s, rows[s]])),
  };
};

declare global {
  interface Window {
    __SG_DATA__?: Storefront;
  }
}

let seed: Storefront | undefined = typeof window === "undefined" ? undefined : window.__SG_DATA__;

/** Build time only: data used while rendering the static pages. */
export const setStorefrontSeed = (data: Storefront) => {
  seed = data;
};
export const getStorefrontSeed = () => seed;

export const useStorefront = () => {
  const query = useQuery({
    queryKey: ["storefront"],
    queryFn: fetchStorefront,
    initialData: () => seed,
    // The copy written into the page is only a head start: always refresh it.
    initialDataUpdatedAt: 0,
    staleTime: 60 * 1000,
  });
  return {
    products: query.data?.products ?? [],
    sections: query.data?.sections ?? {},
    loading: query.isPending,
    /** true once the live data has been checked (or could not be reached). */
    refreshed: query.isFetchedAfterMount || query.isError,
    failed: query.isError && !query.data,
  };
};
