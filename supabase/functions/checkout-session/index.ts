// Abandoned-checkout capture for /order.
//
//   action "save": called (debounced) from the order page as soon as the
//                  customer has typed a valid phone number, and again on every
//                  later change. Creates the order once, then keeps updating
//                  the same row (no duplicates). No email is sent here.
//   action "load": resumes an unpaid order from the link in the payment
//                  reminder email (/order?id=<orderId>&t=<checkoutToken>).
//   action "track": anonymous record of the steps reached on /order and the
//                  device type (table checkout_visits). No personal data.
// deno-lint-ignore-file no-explicit-any
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import {
  CheckoutError,
  corsHeaders,
  isUuid,
  jsonResponse,
  normalizePhone,
  phoneDigitCount,
  resolveCart,
  upsertCheckoutOrder,
} from "../_shared/checkout.ts";

// Keep in step with CheckoutStep in src/lib/checkoutSteps.ts.
const STEPS = [
  "opened", "details_started", "details_done", "wallet_opened", "wallet_cancelled",
  "card_started", "card_complete", "pay_pressed", "pay_failed",
];
const OS = ["iphone", "ipad", "android", "desktop"];
const BROWSERS = [
  "instagram", "snapchat", "tiktok", "facebook", "google_app", "samsung", "edge", "firefox", "chrome", "safari", "other",
];
const WALLETS = ["apple", "google", "other", "none"];
const DAY_MS = 24 * 60 * 60 * 1000;

/** Only known words and numbers are stored, whatever the browser sends. */
async function trackVisit(supabase: any, body: any): Promise<boolean> {
  if (!isUuid(body.visitId) || !STEPS.includes(body.lastStep)) return false;
  const steps: Record<string, number> = {};
  for (const step of STEPS) {
    const ms = body.steps?.[step];
    if (Number.isFinite(ms) && ms >= 0 && ms <= DAY_MS) steps[step] = Math.round(ms);
  }

  const row: Record<string, unknown> = {
    id: body.visitId,
    updated_at: new Date().toISOString(),
    os: OS.includes(body.os) ? body.os : "desktop",
    browser: BROWSERS.includes(body.browser) ? body.browser : "other",
    language: body.language === "en" ? "en" : "ar",
    steps,
    last_step: body.lastStep,
  };
  if (WALLETS.includes(body.wallet)) row.wallet = body.wallet;
  if (/^[A-Z]{2}$/.test(body.country ?? "")) row.country = body.country;

  // Link the visit to its order only with that order's own secret token.
  if (isUuid(body.orderId) && isUuid(body.checkoutToken)) {
    const { data: order } = await supabase
      .from("orders")
      .select("id")
      .eq("id", body.orderId)
      .eq("checkout_token", body.checkoutToken)
      .maybeSingle();
    if (order) row.order_id = order.id;
  }

  const { error } = await supabase.from("checkout_visits").upsert(row, { onConflict: "id" });
  if (error) console.error("checkout-session track:", error.message);
  return !error;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    if (body?.action === "track") return jsonResponse({ success: await trackVisit(supabase, body) });

    if (body?.action === "load") {
      if (!isUuid(body.orderId) || !isUuid(body.checkoutToken)) {
        return jsonResponse({ success: false, error: "not_found" });
      }
      const { data: order } = await supabase
        .from("orders")
        .select("id, checkout_token, customer_name, customer_email, customer_phone, country, city, address, payment_status, order_items(product_id, quantity)")
        .eq("id", body.orderId)
        .eq("checkout_token", body.checkoutToken)
        .maybeSingle();

      if (!order) return jsonResponse({ success: false, error: "not_found" });
      if (order.payment_status === "paid") return jsonResponse({ success: true, paid: true });

      const lines: any[] = order.order_items ?? [];
      const ids = lines.map((l) => l.product_id);
      const { data: products } = ids.length
        ? await supabase.from("products").select("id, name, price, image_url").in("id", ids).eq("is_active", true)
        : { data: [] as any[] };

      const items = lines
        .map((l) => {
          const p = (products ?? []).find((row: any) => row.id === l.product_id);
          return p
            ? { productId: p.id, quantity: l.quantity, name: p.name, price: Number(p.price), image: p.image_url ?? null }
            : null;
        })
        .filter(Boolean);

      return jsonResponse({
        success: true,
        paid: false,
        orderId: order.id,
        checkoutToken: order.checkout_token,
        customer: {
          customerName: order.customer_name,
          customerEmail: order.customer_email,
          customerPhone: order.customer_phone,
          country: order.country,
          city: order.city,
          address: order.address,
        },
        items,
      });
    }

    // ── save ────────────────────────────────────────────────────────────────
    const phone = normalizePhone(body?.customerPhone);
    if (phoneDigitCount(phone) < 8) throw new CheckoutError("رقم الجوال غير صحيح", "invalid_phone");

    const items = await resolveCart(supabase, body?.cartItems);
    const order = await upsertCheckoutOrder(supabase, {
      orderId: body?.orderId,
      checkoutToken: body?.checkoutToken,
      customer: { ...body, customerPhone: phone },
      items,
      stage: "details",
    });

    return jsonResponse({
      success: true,
      orderId: order.id,
      checkoutToken: order.checkoutToken,
      total: order.total,
    });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return jsonResponse({ success: false, error: error.message, code: error.code });
    }
    console.error("checkout-session error:", error);
    return jsonResponse({ success: false, error: "server_error" }, 500);
  }
});
