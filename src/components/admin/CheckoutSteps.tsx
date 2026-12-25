import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchAllRows } from "@/lib/adminOrders";
import type { CheckoutStep } from "@/lib/checkoutSteps";
import { Footprints } from "lucide-react";

const DAYS = 30;

interface Visit {
  id: string;
  os: string;
  browser: string;
  wallet: string | null;
  steps: Partial<Record<CheckoutStep, number>>;
  orders: { payment_status: string | null } | null;
}

const DEVICES = [
  { label: "آيفون / آيباد", match: (v: Visit) => v.os === "iphone" || v.os === "ipad" },
  { label: "أندرويد", match: (v: Visit) => v.os === "android" },
  { label: "كمبيوتر", match: (v: Visit) => v.os === "desktop" },
  { label: "الكل", match: () => true },
];

const paid = (v: Visit) => v.orders?.payment_status === "paid";
const reached = (...steps: CheckoutStep[]) => (v: Visit) => steps.some((s) => v.steps?.[s] !== undefined);

const ROWS: { label: string; match: (v: Visit) => boolean; strong?: boolean }[] = [
  { label: "فتحوا صفحة الدفع", match: () => true, strong: true },
  { label: "بدؤوا كتابة بياناتهم", match: reached("details_started") },
  { label: "أكملوا بيانات التوصيل", match: reached("details_done") },
  { label: "فتحوا Apple Pay أو Google Pay", match: reached("wallet_opened") },
  { label: "أغلقوا نافذة Apple Pay أو Google Pay", match: reached("wallet_cancelled") },
  { label: "لمسوا خانة البطاقة", match: reached("card_started") },
  { label: "أكملوا بيانات البطاقة", match: reached("card_complete") },
  { label: "أكدوا الدفع", match: reached("pay_pressed") },
  { label: "ظهر لهم خطأ في الدفع", match: reached("pay_failed") },
  { label: "دفعوا", match: paid, strong: true },
];

const IN_APP: Record<string, string> = {
  instagram: "إنستغرام",
  snapchat: "سناب شات",
  tiktok: "تيك توك",
  facebook: "فيسبوك",
  google_app: "تطبيق Google",
};

/** How far customers get on the checkout page, by device (last 30 days). */
export function CheckoutSteps() {
  const { data: visits, isError } = useQuery({
    queryKey: ["checkout-visits", DAYS],
    queryFn: async () => {
      const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await fetchAllRows<Visit>((from, to) =>
        supabase
          .from("checkout_visits")
          .select("id, os, browser, wallet, steps, orders(payment_status)")
          .gte("created_at", since)
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to)
          .returns<Visit[]>()
      );
      if (error) throw error;
      return data;
    },
  });

  const columns = DEVICES.map((d) => (visits ?? []).filter(d.match));
  const inApp = Object.entries(IN_APP)
    .map(([key, label]) => ({ label, all: (visits ?? []).filter((v) => v.browser === key) }))
    .filter((a) => a.all.length > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Footprints className="w-5 h-5" />
          أين يتوقف المشترون؟
        </CardTitle>
        <CardDescription>خطوات صفحة الدفع في آخر {DAYS} يومًا، حسب نوع الجهاز</CardDescription>
      </CardHeader>
      <CardContent>
        {isError ? (
          <p className="text-sm text-destructive">تعذّر تحميل خطوات الدفع. حدّث الصفحة وحاول مرة أخرى.</p>
        ) : !visits ? (
          <p className="text-sm text-muted-foreground">جاري التحميل...</p>
        ) : visits.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد زيارات مسجلة بعد. يبدأ التسجيل مع أول مشترٍ يفتح صفحة الدفع.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-2 text-start font-medium text-muted-foreground">الخطوة</th>
                    {DEVICES.map((d) => (
                      <th key={d.label} className="py-2 px-2 text-center font-medium text-muted-foreground whitespace-nowrap">
                        {d.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((row) => (
                    <tr key={row.label} className={`border-b last:border-0 ${row.strong ? "font-bold" : ""}`}>
                      <td className="py-2">{row.label}</td>
                      {columns.map((list, i) => {
                        const n = list.filter(row.match).length;
                        return (
                          <td key={DEVICES[i].label} className="py-2 px-2 text-center tabular-nums whitespace-nowrap">
                            {n}
                            {list.length > 0 && (
                              <span className="text-xs font-normal text-muted-foreground"> ({Math.round((n / list.length) * 100)}%)</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {inApp.length > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                من داخل التطبيقات: {inApp.map((a) => `${a.label} ${a.all.length} (دفع ${a.all.filter(paid).length})`).join("، ")}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
