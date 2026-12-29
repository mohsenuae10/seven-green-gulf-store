import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Elements, PaymentElement, ExpressCheckoutElement, useStripe, useElements } from "@stripe/react-stripe-js";
import type {
  Stripe,
  StripeElementLocale,
  StripeElements,
  StripeElementsOptions,
  StripeExpressCheckoutElementClickEvent,
  StripeExpressCheckoutElementConfirmEvent,
  StripeExpressCheckoutElementOptions,
  StripeExpressCheckoutElementReadyEvent,
} from "@stripe/stripe-js";
import { getStripe } from "@/integrations/stripe/client";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CreditCard, Loader2, Lock, RotateCcw, Shield, Truck } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { countries } from "@/data/countries";
import { trackCheckoutStep, trackWalletShown } from "@/lib/checkoutSteps";
import visaLogo from "@/assets/payment-logos/visa.svg";
import mastercardLogo from "@/assets/payment-logos/mastercard.svg";

/** Customer details returned by Apple Pay / Google Pay. */
export interface ExpressDetails {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  country?: string;
  city?: string;
  address?: string;
}

export interface PreparedPayment {
  clientSecret: string;
  orderId: string;
  amountMinor: number;
  /** Delivery details for the card path. The server no longer puts shipping on the PaymentIntent. */
  shipping?: { name: string; phone?: string; address: { line1: string; city: string; country: string } };
}

interface StripePaymentFormProps {
  /** Current cart total in halalas (SAR × 100). The PaymentIntent is created only when the customer pays. */
  amountMinor: number;
  payLabel: string;
  billingDetails: { name?: string; email?: string; phone?: string };
  /** Country from the delivery details, so the card form doesn't ask for it again. */
  billingCountry?: string;
  /** Error from the parent's own form validation, shown next to the Pay button. */
  formError?: string | null;
  /** Card path: validates the customer-details form; return false to stop. */
  validate: () => boolean;
  /** Saves the order and returns a PaymentIntent for the current cart. */
  prepare: (express?: ExpressDetails) => Promise<PreparedPayment>;
  returnUrl: (orderId: string) => string;
  onProcessingChange?: (processing: boolean) => void;
  /** Customer-details fields, rendered between the wallet button and the card. */
  children?: ReactNode;
  /** "simple" = the admin-selectable mobile-first checkout theme. */
  variant?: "classic" | "simple";
  /** All required delivery fields are filled: the simple theme's button moves on to the card. */
  detailsComplete?: boolean;
}

/**
 * The Visa / Mastercard box. Always open: the wallet button sits at the top of
 * the checkout, so the card is simply the payment step of the form below it.
 */
const CardBox = ({ title, logos, children }: { title: string; logos: string[]; children: ReactNode }) => (
  <div className="rounded-xl border-[1.5px] border-primary ring-1 ring-primary bg-white">
    <div className="flex items-center gap-3 min-h-[52px] px-3.5 py-2.5">
      <span className="flex-1 min-w-0 text-[15px] font-bold text-gray-900">{title}</span>
      <span dir="ltr" className="flex items-center gap-1.5 shrink-0">
        {logos.map((logo) => (
          <img key={logo} src={logo} alt="" className="h-6 w-auto" />
        ))}
      </span>
    </div>
    <div className="px-3.5 pb-3.5 space-y-2.5">{children}</div>
  </div>
);

const SimpleSection = ({ number, title, children }: { number: string; title: string; children: ReactNode }) => (
  <section className="bg-white border border-[#E3EADF] rounded-2xl p-4 space-y-3">
    <h2 className="flex items-center gap-2 text-[15px] font-bold text-gray-900">
      <span className="w-6 h-6 shrink-0 rounded-full bg-primary text-white text-[13px] inline-flex items-center justify-center">
        {number}
      </span>
      {title}
    </h2>
    {children}
  </section>
);

const stripePromise = getStripe();

// Apple Pay / Google Pay may only ship to the store's countries. Stripe refuses
// these three codes as shipping destinations, and passing one crashes the element.
const WALLET_UNSUPPORTED_COUNTRIES = new Set(["SY", "IR", "CU"]);
const WALLET_SHIPPING_COUNTRIES = countries.map((c) => c.code).filter((c) => !WALLET_UNSUPPORTED_COUNTRIES.has(c));

/**
 * If the wallet buttons fail to load (e.g. a Stripe configuration error),
 * hide them instead of crashing the whole checkout — card payment keeps working.
 */
class WalletBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.error("Express checkout failed to load:", error);
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}


/**
 * Which wallet this browser probably has. The browser answers instantly, while
 * Stripe's own check takes seconds on a phone. Only used to hold the button's
 * place at the top, so the form does not jump down under the customer's finger
 * when the real button arrives.
 */
const expectedWallet: "apple" | "google" | null = (() => {
  try {
    const session = (window as unknown as { ApplePaySession?: { canMakePayments: () => boolean } }).ApplePaySession;
    if (session) return session.canMakePayments() ? "apple" : null;
    // Google Pay needs Chrome's payment window; browsers inside apps don't have it.
    return "PaymentRequest" in window && /Android.*Chrome\//.test(navigator.userAgent) ? "google" : null;
  } catch {
    return null;
  }
})();

// Banks in these countries check the postal code against the card, so it stays
// in the card form. Everywhere else it is left out to keep the form short.
const POSTAL_CODE_COUNTRIES = new Set(["US", "GB", "CA"]);

/**
 * The wallet always asks for the delivery address, phone and email, so the
 * details the customer confirms in the Apple Pay / Google Pay sheet are used.
 * (Asking for less once the form was filled stopped the Apple Pay sheet from
 * opening at all, see expressOptions.)
 */
const expressDetailsFromEvent = (event: StripeExpressCheckoutElementConfirmEvent): ExpressDetails => {
  const ship = event.shippingAddress;
  const bill = event.billingDetails;
  const a = ship?.address;
  // No shipping address: keep the typed delivery details (the card's billing
  // address is not a delivery address).
  if (!a?.country) return { customerEmail: bill?.email, customerPhone: bill?.phone };
  return {
    customerName: ship?.name || bill?.name,
    customerEmail: bill?.email,
    customerPhone: bill?.phone,
    country: a.country,
    city: a.city || a.state,
    address: [a.line1, a.line2, a.state, a.postal_code].filter(Boolean).join("، "),
  };
};

/**
 * Apple Pay / Google Pay run inside their OWN Elements instance (see the nested
 * <Elements> below), so the card form can never affect them: a wallet payment
 * works with every field on the page left empty, the wallet then supplies them.
 */
const WalletButtons = ({
  options,
  onReady,
  onClick,
  onCancel,
  onPay,
}: {
  options: StripeExpressCheckoutElementOptions;
  onReady: (event: StripeExpressCheckoutElementReadyEvent) => void;
  onClick: (event: StripeExpressCheckoutElementClickEvent) => void;
  onCancel: () => void;
  onPay: (stripe: Stripe, elements: StripeElements, event: StripeExpressCheckoutElementConfirmEvent) => void;
}) => {
  const stripe = useStripe();
  const elements = useElements();
  return (
    <ExpressCheckoutElement
      options={options}
      onReady={onReady}
      onClick={onClick}
      onCancel={onCancel}
      onConfirm={(event) => {
        if (stripe && elements) onPay(stripe, elements, event);
        else event.paymentFailed({ reason: "fail" });
      }}
    />
  );
};

const CheckoutForm = ({
  amountMinor,
  payLabel,
  billingDetails,
  billingCountry = "",
  formError,
  validate,
  prepare,
  returnUrl,
  onProcessingChange,
  children,
  variant = "classic",
  detailsComplete = false,
  elementsOptions,
}: StripePaymentFormProps & { elementsOptions: StripeElementsOptions }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { language } = useLanguage();
  const isAr = language === "ar";
  const [isProcessing, setIsProcessing] = useState(false);
  const [walletProcessing, setWalletProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [available, setAvailable] = useState<StripeExpressCheckoutElementReadyEvent["availablePaymentMethods"]>();
  const [walletsChecked, setWalletsChecked] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);
  const [cardReady, setCardReady] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const walletReadyRef = useRef(false);

  const hasWallets = !!available && Object.values(available).some(Boolean);
  // The device should have a wallet but Stripe's button hasn't loaded yet.
  const walletLoading = !!expectedWallet && !walletsChecked;

  // Stripe slow to report on wallets: after 20 s stop holding the button's place.
  useEffect(() => {
    const giveUp = setTimeout(() => {
      if (!walletReadyRef.current) setWalletsChecked(true);
    }, 20000);
    return () => clearTimeout(giveUp);
  }, []);

  const generic = isAr ? "تعذّر إتمام الدفع. حاول مرة أخرى." : "Payment could not be completed. Please try again.";

  const setProcessing = (value: boolean) => {
    setIsProcessing(value);
    onProcessingChange?.(value);
  };

  const pay = async (
    stripeApi: Stripe,
    elementsApi: StripeElements,
    express?: ExpressDetails,
    event?: StripeExpressCheckoutElementConfirmEvent
  ) => {
    setProcessing(true);
    setWalletProcessing(!!express);
    setError(null);
    setWalletError(null);
    trackCheckoutStep("pay_pressed");

    const fail = (message: string) => {
      trackCheckoutStep("pay_failed");
      event?.paymentFailed({ reason: "fail" });
      // Show the message where the customer is: next to the button they pressed.
      if (express) setWalletError(message);
      else setError(message);
      setWalletProcessing(false);
      setProcessing(false);
    };

    const { error: submitError } = await elementsApi.submit();
    if (submitError) return fail(submitError.message || generic);

    let prepared: PreparedPayment;
    try {
      prepared = await prepare(express);
    } catch (e) {
      return fail(e instanceof Error && e.message ? e.message : generic);
    }

    if (prepared.amountMinor !== amountMinor) {
      return fail(
        isAr
          ? "تم تحديث سعر أحد المنتجات. راجع الإجمالي الجديد ثم حاول مرة أخرى."
          : "A product price was updated. Please review the new total and try again."
      );
    }

    const billing = {
      ...Object.fromEntries(Object.entries(billingDetails).filter(([, v]) => typeof v === "string" && v.trim() !== "")),
      // Required: Stripe rejects the payment if a field hidden with "never" isn't passed here.
      address: { country: billingCountry },
    };

    const { error: confirmError } = await stripeApi.confirmPayment({
      elements: elementsApi,
      clientSecret: prepared.clientSecret,
      confirmParams: {
        return_url: returnUrl(prepared.orderId),
        // Wallets attach the shipping the customer chose in the sheet by themselves.
        ...(express
          ? {}
          : {
              payment_method_data: { billing_details: billing },
              ...(prepared.shipping ? { shipping: prepared.shipping } : {}),
            }),
      },
    });

    // On success Stripe redirects to return_url, so we only get here on error.
    if (confirmError) fail(confirmError.message || generic);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProcessing || !stripe || !elements) return;
    if (!validate()) return;
    if (variant === "simple" && !cardComplete) {
      // Not an error: just take the customer to the next thing to fill in.
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      elements.getElement("payment")?.focus();
      return;
    }
    await pay(stripe, elements);
  };

  const handleExpressClick = (event: StripeExpressCheckoutElementClickEvent) => {
    if (isProcessing) {
      event.reject();
      return;
    }
    setWalletError(null);
    trackCheckoutStep("wallet_opened");
    event.resolve();
  };

  const handleExpressReady = (event: StripeExpressCheckoutElementReadyEvent) => {
    walletReadyRef.current = true;
    const wallets = event.availablePaymentMethods;
    setAvailable(wallets);
    setWalletsChecked(true);
    trackWalletShown(
      wallets?.applePay ? "apple" : wallets?.googlePay ? "google" : wallets && Object.values(wallets).some(Boolean) ? "other" : "none"
    );
  };

  const showWallet = hasWallets || walletLoading;

  const expressOptions = useMemo<StripeExpressCheckoutElementOptions>(
    () => ({
      buttonHeight: 48,
      buttonType: { applePay: "buy", googlePay: "buy" },
      // By default Stripe hides Google Pay from most Android customers, even where it
      // works. "always" shows it on every phone that supports it; a customer who has
      // not set it up yet signs in first. iPhone keeps Stripe's default.
      ...(expectedWallet === "google" && { paymentMethods: { googlePay: "always" as const } }),
      // Fixed on purpose: always ask for everything. Switching these off once the
      // form was filled (to avoid asking twice) made Apple Pay's sheet stop
      // opening on iPhone: tapping the button did nothing.
      emailRequired: true,
      phoneNumberRequired: true,
      shippingAddressRequired: true,
      allowedShippingCountries: WALLET_SHIPPING_COUNTRIES,
      shippingRates: [{ id: "free-shipping", displayName: isAr ? "شحن مجاني" : "Free shipping", amount: 0 }],
    }),
    [isAr]
  );

  const shownError = formError || error;

  const expressElement = (
    <Elements stripe={stripePromise} options={elementsOptions}>
      <WalletBoundary
        onFail={() => {
          setAvailable(undefined);
          setWalletsChecked(true);
        }}
      >
        <WalletButtons
          options={expressOptions}
          onReady={handleExpressReady}
          onClick={handleExpressClick}
          onCancel={() => trackCheckoutStep("wallet_cancelled")}
          onPay={(stripeApi, elementsApi, event) => pay(stripeApi, elementsApi, expressDetailsFromEvent(event), event)}
        />
      </WalletBoundary>
    </Elements>
  );

  const walletNote = (
    <p className="text-xs text-center text-[#5B6656] leading-relaxed">
      {isAr
        ? "أسرع طريقة: لا حاجة لتعبئة الحقول أدناه، ستختار عنوان التوصيل ورقم الجوال في نافذة الدفع."
        : "Fastest way: no need to fill in the fields below. You'll choose your delivery address and phone in the payment window."}
    </p>
  );

  const walletErrorAlert = walletError && (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertDescription className={isAr ? "text-right" : "text-left"}>
        {walletError} {isAr ? "لم يتم خصم أي مبلغ." : "You have not been charged."}
      </AlertDescription>
    </Alert>
  );

  // After the Apple Pay sheet closes the page would otherwise look like an
  // empty form for a few seconds, as if the customer still had to fill it in.
  const walletOverlay = walletProcessing && (
    <div className="fixed inset-0 z-50 bg-white/95 flex flex-col items-center justify-center gap-3 px-6 text-center" role="status">
      <Loader2 className="w-10 h-10 animate-spin text-primary" />
      <p className="text-lg font-bold text-gray-900">{isAr ? "جاري تأكيد الدفع..." : "Confirming your payment..."}</p>
      <p className="text-sm text-[#5B6656]">
        {isAr ? "لا تغلق الصفحة، ستنتقل لتأكيد طلبك خلال ثوانٍ." : "Please don't close this page. You'll see your order confirmation in a few seconds."}
      </p>
    </div>
  );

  const cardElement = (
    <div ref={cardRef}>
      {/* The card section opens straight away; this holds its place until Stripe's fields arrive. */}
      {!cardReady && (
        <div className="space-y-3 py-1" role="status">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[52px] rounded-xl bg-[#EEF2EB] animate-pulse" />
          ))}
          <p className="flex items-center justify-center gap-2 text-xs text-[#5B6656]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {isAr ? "جاري تحميل نموذج البطاقة الآمن..." : "Loading the secure card form..."}
          </p>
        </div>
      )}
      <PaymentElement
        onReady={() => setCardReady(true)}
        onLoadError={() => {
          setCardReady(true);
          setError(
            isAr
              ? "تعذّر تحميل نموذج البطاقة. حدّث الصفحة وحاول مرة أخرى."
              : "The card form could not load. Please refresh the page and try again."
          );
        }}
        onChange={(event) => {
          setCardComplete(event.complete);
          if (event.complete) trackCheckoutStep("card_complete");
        }}
        onFocus={() => trackCheckoutStep("card_started")}
        options={{
          layout: "tabs",
          // Wallets have their own button at the top; don't show them twice.
          wallets: { applePay: "never", googlePay: "never" },
          fields: {
            billingDetails: {
              address: POSTAL_CODE_COUNTRIES.has(billingCountry) ? { country: "never" } : "if_required",
            },
          },
          // Tells the postal code field which country's format to expect.
          defaultValues: { billingDetails: { address: { country: billingCountry || undefined } } },
        }}
      />
    </div>
  );

  // Apple Pay / Google Pay: first thing on the page, one tap opens the payment sheet.
  // Rendered before Stripe knows whether a wallet exists: display:none can stop it loading.
  const walletSection = (
    <div className={showWallet ? "space-y-3" : `invisible h-0 overflow-hidden ${variant === "simple" ? "-mb-3.5" : "-mb-4"}`} data-wallet-section>
      <div className="space-y-2">
        <div className="relative min-h-[48px]">
          {expressElement}
          {/* Holds the button's place until Stripe's real button is ready. Deliberately
              grey with text, so nobody mistakes it for the Apple Pay button itself. */}
          {walletLoading && (
            <div
              className="absolute inset-0 rounded-md bg-[#EEF2EB] border border-[#D3DCCD] flex items-center justify-center gap-2 text-sm font-semibold text-[#5B6656]"
              role="status"
              data-wallet-placeholder
            >
              <Loader2 className="w-4 h-4 animate-spin" />
              {expectedWallet === "apple"
                ? isAr ? "جاري تجهيز Apple Pay..." : "Getting Apple Pay ready..."
                : isAr ? "جاري تجهيز Google Pay..." : "Getting Google Pay ready..."}
            </div>
          )}
        </div>
        {walletNote}
        {walletErrorAlert}
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <div className="h-px flex-1 bg-border" />
        <span>{isAr ? "أو عبّئ بياناتك وادفع بالبطاقة" : "or fill in your details and pay by card"}</span>
        <div className="h-px flex-1 bg-border" />
      </div>
    </div>
  );

  const cardSection = (
    <CardBox title={isAr ? "فيزا / ماستركارد" : "Visa / Mastercard"} logos={[visaLogo, mastercardLogo]}>
      {cardElement}
    </CardBox>
  );

  const processingContent = (
    <>
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      {isAr ? "جاري معالجة الدفع..." : "Processing payment..."}
    </>
  );

  // ── "Simple" theme: numbered sections + pay bar fixed to the bottom ─────
  if (variant === "simple") {
    const trust = [
      { icon: Shield, label: isAr ? "دفع مشفّر" : "Encrypted" },
      { icon: Truck, label: isAr ? "شحن مجاني" : "Free shipping" },
      { icon: RotateCcw, label: isAr ? "ضمان 30 يوم" : "30-day guarantee" },
    ];

    const readyToPay = detailsComplete && cardComplete;
    const nextStepLabel = !detailsComplete
      ? isAr ? "أكمل بيانات التوصيل" : "Complete your delivery details"
      : isAr ? "أدخل بيانات البطاقة" : "Enter your card details";

    return (
      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        {walletOverlay}
        {walletSection}

        <SimpleSection number={isAr ? "١" : "1"} title={isAr ? "بيانات التوصيل" : "Delivery details"}>
          {children}
        </SimpleSection>

        <SimpleSection number={isAr ? "٢" : "2"} title={isAr ? "طريقة الدفع" : "Payment method"}>
          {cardSection}
        </SimpleSection>

        <div className="grid grid-cols-3 gap-2">
          {trust.map(({ icon: Icon, label }) => (
            <div key={label} className="bg-white border border-[#E3EADF] rounded-xl py-2.5 px-1 flex flex-col items-center gap-1 text-center">
              <Icon className="w-5 h-5 text-primary" />
              <span className="text-xs font-bold">{label}</span>
            </div>
          ))}
        </div>

        {/* Room for the fixed pay bar */}
        <div className="h-36" aria-hidden="true" />

        <div className="fixed inset-x-0 bottom-0 z-40 bg-white border-t border-[#E3EADF] shadow-[0_-6px_20px_rgba(31,42,27,0.08)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="max-w-xl mx-auto space-y-2">
            {shownError && (
              <Alert variant="destructive" className="py-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className={isAr ? "text-right" : "text-left"}>{shownError}</AlertDescription>
              </Alert>
            )}
            <Button
              type="submit"
              size="lg"
              className={`w-full h-14 rounded-xl text-lg font-extrabold ${
                readyToPay || isProcessing
                  ? "bg-primary hover:bg-primary/90 text-white"
                  : "bg-[#E9F0E6] hover:bg-[#DDE8D8] text-[#2A3D25] border border-primary"
              }`}
              disabled={!stripe || isProcessing}
            >
              {isProcessing ? (
                processingContent
              ) : readyToPay ? (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  {payLabel}
                </>
              ) : (
                nextStepLabel
              )}
            </Button>
            <p className="text-[11px] text-center text-[#5B6656]">
              {isAr
                ? "يتم الخصم بالريال السعودي · لن يُخصم أي مبلغ قبل ضغطك على «ادفع»"
                : "Charged in Saudi Riyals (SAR) · nothing is charged until you press Pay"}
            </p>
          </div>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {walletOverlay}
      {walletSection}

      {/* 1. Customer details (from the order page) */}
      {children}

      {/* 2. Card */}
      <div className="space-y-2">
        <p className={`text-sm font-semibold text-gray-800 flex items-center gap-2 ${isAr ? "text-right" : "text-left"}`}>
          <CreditCard className="w-4 h-4" />
          {isAr ? "طريقة الدفع" : "Payment method"}
        </p>
        {cardSection}
      </div>

      {shownError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className={isAr ? "text-right" : "text-left"}>{shownError}</AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        variant="hero"
        size="lg"
        className="w-full mobile-button touch-target"
        disabled={!stripe || isProcessing}
      >
        {isProcessing ? (
          processingContent
        ) : (
          <>
            <Lock className="mr-2 h-4 w-4" />
            {payLabel}
          </>
        )}
      </Button>

      <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1">
        <Lock className="w-3 h-3" />
        {isAr
          ? "دفع آمن ومشفّر عبر Stripe • يتم الخصم بالريال السعودي"
          : "Secure encrypted payment via Stripe • Charged in Saudi Riyals (SAR)"}
      </p>
    </form>
  );
};

// Constant on purpose: Stripe does not allow changing `fonts` after mount.
const STRIPE_FONTS = [{ cssSrc: "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap" }];

const StripePaymentForm = (props: StripePaymentFormProps) => {
  const { language } = useLanguage();
  const isSimple = props.variant === "simple";

  // Deferred-intent mode: the card form shows immediately with the cart
  // amount; the PaymentIntent is created only when the customer pays.
  const options = useMemo<StripeElementsOptions>(
    () => ({
      mode: "payment",
      amount: props.amountMinor,
      currency: "sar",
      locale: (language === "ar" ? "ar" : "en") as StripeElementLocale,
      fonts: STRIPE_FONTS,
      appearance: isSimple
        ? {
            // Match the simple theme's own fields: taller inputs, 16px text
            // (no iOS zoom), brand olive green.
            theme: "stripe",
            variables: {
              colorPrimary: "#53763F",
              colorText: "#1F2A1B",
              borderRadius: "12px",
              spacingUnit: "3px",
              fontSizeBase: "16px",
              fontFamily: "Cairo, sans-serif",
            },
            rules: {
              ".Input": { padding: "14px", border: "1.5px solid #D3DCCD", boxShadow: "none" },
              ".Input:focus": { border: "1.5px solid #53763F", boxShadow: "0 0 0 3px rgba(83,118,63,0.18)" },
              ".Label": { fontWeight: "600", fontSize: "14px" },
              ".Tab": { padding: "10px 12px" },
            },
          }
        : {
            theme: "stripe",
            variables: {
              colorPrimary: "#16a34a",
              borderRadius: "8px",
              spacingUnit: "3px",
              fontSizeBase: "14px",
              fontFamily: "Cairo, sans-serif",
            },
            rules: {
              ".Input": { padding: "10px 12px" },
              ".Tab": { padding: "8px 12px" },
            },
          },
    }),
    [props.amountMinor, language, isSimple]
  );

  return (
    <Elements stripe={stripePromise} options={options}>
      <CheckoutForm {...props} elementsOptions={options} />
    </Elements>
  );
};

export default StripePaymentForm;
