import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { OFFERS_QUERY_KEY, cacheOffers } from "@/hooks/useOffers";
import { priceBundle } from "@/lib/offerBundles";
import { SHAMPOO_ID, SOAP_ID } from "@/seo/config";
import { OFFERS_SECTION, normalizeOffers, readOffers, type OffersConfig } from "../../../supabase/functions/_shared/offers";

const OFFERS = [
  { key: "two", label: "صابونتان", priceLabel: "سعر الصابونتين معًا (ريال)" },
  { key: "three", label: "3 صابونات", priceLabel: "سعر الثلاث معًا (ريال)" },
  { key: "shampoo", label: "الشامبو مع الصابونة", priceLabel: "سعر الشامبو مع الصابونة (ريال)" },
] as const;
type OfferKey = (typeof OFFERS)[number]["key"];

const PREVIEW: { label: string; soap: number; shampoo: number; needs: OfferKey[] }[] = [
  { label: "صابونتان", soap: 2, shampoo: 0, needs: ["two"] },
  { label: "3 صابونات", soap: 3, shampoo: 0, needs: ["three"] },
  { label: "صابونة + شامبو", soap: 1, shampoo: 1, needs: ["shampoo"] },
  { label: "3 صابونات + شامبو", soap: 3, shampoo: 1, needs: ["three", "shampoo"] },
];

interface OfferForm {
  enabled: boolean;
  offers: Record<OfferKey, { on: boolean; price: string }>;
}

const EMPTY: OfferForm = {
  enabled: false,
  offers: { two: { on: true, price: "" }, three: { on: true, price: "" }, shampoo: { on: true, price: "" } },
};

/** An offer that is switched off keeps its price, ready for the next time. */
const toConfig = ({ enabled, offers }: OfferForm): OffersConfig => {
  const rule = (key: OfferKey) => ({ price: Number(offers[key].price), ...(offers[key].on ? {} : { off: true }) });
  return readOffers({
    enabled,
    tiers: [
      { productId: SOAP_ID, qty: 2, ...rule("two") },
      { productId: SOAP_ID, qty: 3, ...rule("three") },
    ],
    together: [{ productId: SHAMPOO_ID, withProductId: SOAP_ID, ...rule("shampoo") }],
  });
};

const toForm = (content: unknown): OfferForm => {
  const saved = readOffers(content);
  const tier = (qty: number) => saved.tiers.find((t) => t.productId === SOAP_ID && t.qty === qty);
  const field = (rule?: { price: number; off?: true }) => ({ on: !rule?.off, price: String(rule?.price ?? "") });
  return {
    enabled: saved.enabled,
    offers: {
      two: field(tier(2)),
      three: field(tier(3)),
      shampoo: field(saved.together.find((t) => t.productId === SHAMPOO_ID)),
    },
  };
};

/** Admin → العروض: switches and prices of the soap quantity offers and of the shampoo bought with a soap. */
export default function OffersManagement() {
  const [form, setForm] = useState(EMPTY);
  const [changed, setChanged] = useState(false);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [rowId, setRowId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    (async () => {
      const [row, products] = await Promise.all([
        supabase.from("site_content").select("id, content").eq("section", OFFERS_SECTION).maybeSingle(),
        supabase.from("products").select("id, price").in("id", [SOAP_ID, SHAMPOO_ID]),
      ]);
      // Saving over offers that could not be read would replace them with empty ones.
      if (row.error || products.error) setLoadFailed(true);
      setPrices(Object.fromEntries((products.data ?? []).map((p) => [p.id, Number(p.price)])));
      if (row.data) {
        setRowId(row.data.id);
        setForm(toForm(row.data.content));
      }
      setLoading(false);
    })();
  }, []);

  const edit = (change: (f: OfferForm) => OfferForm) => {
    setForm(change);
    setChanged(true);
  };
  const editOffer = (key: OfferKey, change: Partial<OfferForm["offers"][OfferKey]>) =>
    edit((f) => ({ ...f, offers: { ...f.offers, [key]: { ...f.offers[key], ...change } } }));

  const save = async () => {
    setSaving(true);
    try {
      const config = toConfig(form);
      const payload = { section: OFFERS_SECTION, title: "العروض", description: "", content: { ...config } };
      const { data, error } = rowId
        ? await supabase.from("site_content").update(payload).eq("id", rowId).select("id").single()
        : await supabase.from("site_content").insert(payload).select("id").single();
      if (error) throw error;
      const live = normalizeOffers(config);
      setRowId(data.id);
      setChanged(false);
      cacheOffers(live);
      queryClient.setQueryData(OFFERS_QUERY_KEY, live);
      const showing = live.enabled && live.tiers.length + live.together.length > 0;
      toast({ title: "تم الحفظ ✓", description: showing ? "العروض المفعّلة ظاهرة الآن للزوار" : "العروض متوقفة ولا تظهر للزوار" });
    } catch (e) {
      console.error("Offers save failed:", e);
      toast({ title: "خطأ", description: "فشل حفظ العروض", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  if (loadFailed) return <p className="p-6 text-red-700">تعذّر تحميل العروض. حدّث الصفحة وحاول مرة أخرى.</p>;

  const live = normalizeOffers(toConfig(form));
  const unit = { soap: prices[SOAP_ID] ?? 0, shampoo: prices[SHAMPOO_ID] ?? 0 };

  return (
    <div className="space-y-6 pb-24" dir="rtl">
      <Card>
        <CardHeader>
          <CardTitle>العروض</CardTitle>
          <CardDescription>
            سعر القطعة الآن: الصابونة {unit.soap} ريال، الشامبو {unit.shampoo} ريال. تغيّره من قسم «المنتجات».
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-3">
            <Switch dir="ltr" id="offers-enabled" checked={form.enabled} onCheckedChange={(enabled) => edit((f) => ({ ...f, enabled }))} />
            <Label htmlFor="offers-enabled" className="text-base font-bold">
              إظهار العروض في الموقع
            </Label>
          </div>
          <div className={`grid sm:grid-cols-3 gap-4 ${form.enabled ? "" : "opacity-60"}`}>
            {OFFERS.map(({ key, label, priceLabel }) => {
              const offer = form.offers[key];
              return (
                <div key={key} className="rounded-xl border p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor={`offer-${key}-on`} className="font-bold">
                      {label}
                    </Label>
                    <Switch dir="ltr" id={`offer-${key}-on`} checked={offer.on} onCheckedChange={(on) => editOffer(key, { on })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`offer-${key}`} className="text-sm text-gray-600">
                      {priceLabel}
                    </Label>
                    <Input
                      id={`offer-${key}`}
                      type="number"
                      min="0"
                      step="0.5"
                      inputMode="decimal"
                      value={offer.price}
                      onChange={(e) => editOffer(key, { price: e.target.value })}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>ما سيدفعه العميل</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {PREVIEW.map(({ label, needs, ...bundle }) => {
              const { shown, total, subtotal, saved } = priceBundle(bundle, unit, live);
              const off = !form.enabled || needs.some((key) => !form.offers[key].on);
              return (
                <li key={label} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{label}</span>
                  {shown ? (
                    <span>
                      <b>{total} ريال</b> <span className="text-sm text-gray-600">بدل {subtotal} (توفير {saved})</span>
                    </span>
                  ) : off ? (
                    <span className="text-sm text-gray-600">متوقف، لا يظهر للزوار</span>
                  ) : (
                    <span className="text-sm text-amber-700">لا يظهر: السعر لا يوفّر على العميل مقارنة بسعر القطعة</span>
                  )}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      <div className="sticky bottom-20 lg:bottom-4 z-10 flex items-center justify-end gap-3">
        {changed && <span className="rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900">لم تُحفظ التغييرات بعد</span>}
        <Button size="lg" onClick={save} disabled={saving} className="shadow-lg min-w-40">
          {saving ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <Check className="w-4 h-4 ml-2" />}
          حفظ العروض
        </Button>
      </div>
    </div>
  );
}
