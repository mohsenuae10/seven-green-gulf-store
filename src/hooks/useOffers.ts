import { useQuery } from "@tanstack/react-query";
import { getStorefrontSeed } from "@/data/storefront";
import { supabase } from "@/integrations/supabase/client";
import { NO_OFFERS, OFFERS_SECTION, normalizeOffers, type OffersConfig } from "../../supabase/functions/_shared/offers";

export const OFFERS_QUERY_KEY = ["offers"] as const;
const CACHE_KEY = "sg_offers";

export const cacheOffers = (offers: OffersConfig) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(offers));
  } catch {
    // storage unavailable
  }
};

/** Last known offers, so the cart total does not jump while the live ones load. */
const knownOffers = (): OffersConfig | undefined => {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) return normalizeOffers(JSON.parse(cached));
  } catch {
    // unreadable cache: use the page's own copy
  }
  const raw = getStorefrontSeed()?.sections[OFFERS_SECTION];
  return raw ? normalizeOffers(raw) : undefined;
};

const fetchOffers = async (): Promise<OffersConfig> => {
  const { data, error } = await supabase.from("site_content").select("content").eq("section", OFFERS_SECTION).maybeSingle();
  if (error) throw error;
  const offers = normalizeOffers(data?.content);
  cacheOffers(offers);
  return offers;
};

/** The offers set in Admin → العروض (none until they are switched on). */
export const useOffers = (): OffersConfig => {
  const { data } = useQuery({
    queryKey: OFFERS_QUERY_KEY,
    queryFn: fetchOffers,
    initialData: knownOffers,
    initialDataUpdatedAt: 0,
    staleTime: 60 * 1000,
  });
  return data ?? NO_OFFERS;
};
