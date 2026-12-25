/**
 * Google Ads conversions. Paste the label of each conversion action from
 * Google Ads (the part after "AW-17646380077/"). While a label is empty,
 * nothing is sent: Google rejects events without a valid label.
 */
const LABELS = {
  purchase: "",
  beginCheckout: "",
};

export const trackGoogleAdsConversion = (event: keyof typeof LABELS, params: Record<string, unknown> = {}) => {
  const label = LABELS[event];
  if (!label || typeof window.gtag === "undefined") return;
  window.gtag("event", "conversion", { send_to: `AW-17646380077/${label}`, ...params });
};
