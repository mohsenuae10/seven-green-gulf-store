// Anonymous record of how far a customer gets on /order, so the owner can see
// at which step, and on which device, people leave. One row per visit in
// checkout_visits. Never contains names, phones, addresses or card details.
import { supabase } from "@/integrations/supabase/client";
import { readCheckoutSession } from "@/lib/checkoutSession";

/** In the order a customer normally meets them. Keep in step with STEPS in supabase/functions/checkout-session. */
export type CheckoutStep =
  | "opened"
  | "details_started"
  | "details_done"
  | "wallet_opened"
  | "wallet_cancelled"
  | "card_started"
  | "card_complete"
  | "pay_pressed"
  | "pay_failed";

export type WalletShown = "apple" | "google" | "other" | "none";

/** iPads report themselves as Macs, but only they have a touch screen. */
const deviceOs = (ua: string) =>
  /iPhone|iPod/.test(ua) ? "iphone"
  : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "ipad"
  : /Android/.test(ua) ? "android"
  : "desktop";

/** Browsers inside other apps come first: they also name Safari or Chrome. */
const browserName = (ua: string) =>
  /Instagram/.test(ua) ? "instagram"
  : /Snapchat/.test(ua) ? "snapchat"
  : /TikTok|musical_ly|BytedanceWebview/i.test(ua) ? "tiktok"
  : /FBAN|FBAV|FB_IAB/.test(ua) ? "facebook"
  : /GSA\//.test(ua) ? "google_app"
  : /SamsungBrowser/.test(ua) ? "samsung"
  : /Edg/.test(ua) ? "edge"
  : /Firefox|FxiOS/.test(ua) ? "firefox"
  : /Chrome|CriOS/.test(ua) ? "chrome"
  : /Safari/.test(ua) ? "safari"
  : "other";

interface Visit {
  id: string;
  startedAt: number;
  /** Step -> milliseconds after the page opened, first time only. */
  steps: Partial<Record<CheckoutStep, number>>;
  lastStep: CheckoutStep;
  wallet?: WalletShown;
  country?: string;
}

let visit: Visit | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** Sends the whole visit so far, one request at a time so an older state never lands last. */
const send = (current: Visit) => {
  const snapshot = { visitId: current.id, steps: { ...current.steps }, lastStep: current.lastStep, wallet: current.wallet, country: current.country };
  queue = queue
    .then(() => {
      const session = readCheckoutSession();
      return supabase.functions.invoke("checkout-session", {
        body: {
          action: "track",
          os: deviceOs(navigator.userAgent),
          browser: browserName(navigator.userAgent),
          language: document.documentElement.lang === "en" ? "en" : "ar",
          ...snapshot,
          orderId: session?.orderId,
          checkoutToken: session?.checkoutToken,
        },
      });
    })
    // Statistics only: a failure here must never reach the customer.
    .catch(() => undefined);
};

/** Call when the checkout is shown with something in the cart. */
export const startCheckoutVisit = () => {
  try {
    visit = { id: crypto.randomUUID(), startedAt: Date.now(), steps: { opened: 0 }, lastStep: "opened" };
    send(visit);
  } catch {
    visit = null; // very old browser: skip the statistics
  }
};

/** Goes along with the next step; not worth a request of its own. */
export const setCheckoutCountry = (country: string) => {
  if (visit) visit.country = country;
};

export const trackCheckoutStep = (step: CheckoutStep) => {
  if (!visit || visit.lastStep === step) return;
  // Typing calls this on every letter: the delivery details count once.
  if (step.startsWith("details") && visit.steps[step] !== undefined) return;
  visit.steps[step] ??= Date.now() - visit.startedAt;
  visit.lastStep = step;
  send(visit);
};

/** Which wallet button the customer was really offered. */
export const trackWalletShown = (wallet: WalletShown) => {
  if (!visit || visit.wallet === wallet) return;
  visit.wallet = wallet;
  send(visit);
};
