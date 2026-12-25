import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import { CheckCircle, Package, Truck, Phone, Mail, Home, Loader2, XCircle, RotateCcw } from "lucide-react";
import { CONTACT_INFO } from "@/config/contact";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { trackGoogleAdsConversion } from "@/lib/googleAds";
import { trackPurchase } from "@/lib/metaPixel";
import { useCart } from "@/contexts/CartContext";
import { useLangPath, useLanguage } from "@/hooks/useLanguage";
import { clearCheckoutSession } from "@/lib/checkoutSession";
import { getStripe } from "@/integrations/stripe/client";

// TypeScript declaration for gtag
declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

interface OrderData {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  country: string;
  city: string;
  address: string;
  total_amount: number;
  currency: string;
  status: string;
  payment_status: string;
  created_at: string;
  updated_at: string;
}

const PURCHASE_TRACKED_KEY = "sg_meta_purchase_tracked";

const wasPurchaseTracked = (orderId: string) => {
  try {
    return JSON.parse(localStorage.getItem(PURCHASE_TRACKED_KEY) || "[]").includes(orderId);
  } catch {
    return false;
  }
};

const markPurchaseTracked = (orderId: string) => {
  try {
    const tracked = JSON.parse(localStorage.getItem(PURCHASE_TRACKED_KEY) || "[]");
    localStorage.setItem(PURCHASE_TRACKED_KEY, JSON.stringify([...tracked, orderId].slice(-50)));
  } catch {
    // ignore storage errors
  }
};

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order_id');
  // Added by Stripe to the return URL after a payment.
  const paymentClientSecret = searchParams.get('payment_intent_client_secret');
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const { clearCart } = useCart();
  const langPath = useLangPath();
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);

  // Once the order is confirmed paid, empty the cart and forget the checkout
  // session so the next visit to /order starts a fresh order.
  useEffect(() => {
    if (orderData?.payment_status === 'paid') {
      clearCart();
      clearCheckoutSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderData?.payment_status]);

  useEffect(() => {
    let cancelled = false;
    let conversionTracked = false;

    // This page is DISPLAY-ONLY. The Stripe webhook is the single source of
    // truth that marks an order paid in the database. For what the customer
    // SEES, Stripe's own answer comes first: after a payment Stripe redirects
    // here with the PaymentIntent's client secret, so we ask Stripe directly.
    // Reading only the database showed "payment failed" to a customer who had
    // just paid: the order still carried "failed" from an earlier declined
    // attempt, and the page stopped one second before the webhook marked it paid.
    const fetchStripeStatus = async (): Promise<string | null> => {
      if (!paymentClientSecret) return null;
      try {
        const stripe = await getStripe();
        const result = await stripe?.retrievePaymentIntent(paymentClientSecret);
        return result?.paymentIntent?.status ?? null;
      } catch (stripeError) {
        console.warn("[PaymentSuccess] could not read the payment status from Stripe:", stripeError);
        return null;
      }
    };

    const fetchOrder = async () => {
      const { data, error: orderError } = await supabase
        .rpc('get_order_secure', { order_id_param: orderId });
      if (orderError) throw new Error(orderError.message);
      if (!data || data.length === 0) throw new Error(tx("الطلب غير موجود", "Order not found"));
      return data[0] as OrderData;
    };

    const trackConversion = (order: OrderData) => {
      console.log("[PaymentSuccess] trackConversion() called for order:", order.id, "payment_status:", order.payment_status);
      if (conversionTracked) {
        console.log("[PaymentSuccess] SKIPPED — already tracked this mount (conversionTracked=true)");
        return;
      }
      if (wasPurchaseTracked(order.id)) {
        console.log("[PaymentSuccess] SKIPPED — order already in localStorage dedup list:", order.id);
        return;
      }
      conversionTracked = true;
      markPurchaseTracked(order.id);
      console.log("[PaymentSuccess] proceeding to fire Purchase for order:", order.id, "amount:", order.total_amount, order.currency);
      trackGoogleAdsConversion("purchase", {
        value: order.total_amount,
        currency: order.currency,
        transaction_id: order.id,
      });
      // Meta Pixel Purchase Conversion Event — only fires once the order is
      // confirmed paid, using the order's real settlement amount/currency.
      trackPurchase({
        value: order.total_amount,
        currency: order.currency,
        orderId: order.id,
      });
      console.log("[PaymentSuccess] trackPurchase() call returned for order:", order.id);
    };

    const run = async () => {
      if (!orderId) {
        setError(tx("معرف الطلب غير موجود", "The order number is missing"));
        setLoading(false);
        return;
      }

      try {
        // Poll for the webhook to confirm the payment. Stripe webhooks can lag
        // a few seconds behind the redirect, so we keep retrying for up to ~2
        // minutes rather than giving up after a few seconds and silently
        // missing the Purchase conversion event.
        const maxAttempts = 40;
        let stripeStatus: string | null = null;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          if (stripeStatus !== "succeeded" && stripeStatus !== "requires_payment_method") {
            stripeStatus = await fetchStripeStatus();
          }
          const dbOrder = await fetchOrder();
          console.log(`[PaymentSuccess] poll attempt ${attempt + 1}/${maxAttempts} — order ${dbOrder.id} payment_status=${dbOrder.payment_status} stripe=${stripeStatus}`);
          if (cancelled) return;

          // Stripe has the money: show it as paid even if the webhook hasn't landed yet.
          // Stripe says it failed: show that, whatever the database still says.
          // Still processing: never show an old "failed" left by an earlier attempt.
          let paymentStatus = dbOrder.payment_status;
          if (stripeStatus === "succeeded") paymentStatus = "paid";
          else if (stripeStatus === "requires_payment_method" && paymentStatus !== "paid") paymentStatus = "failed";
          else if (stripeStatus === "processing" && paymentStatus === "failed") paymentStatus = "pending";
          // No answer from Stripe: a "failed" may be left over from an earlier
          // attempt, so show "confirming" for the first ~15 s instead.
          else if (stripeStatus === null && paymentStatus === "failed" && attempt < 5) paymentStatus = "pending";
          const order = { ...dbOrder, payment_status: paymentStatus };

          setOrderData(order);
          // Stop showing the generic loading skeleton as soon as we have any
          // order data — the "pending confirmation" UI takes over from here
          // while polling continues quietly in the background.
          setLoading(false);

          if (order.payment_status === 'paid') {
            trackConversion(order);
            break;
          }
          // Without Stripe's answer, a "failed" in the database may be left over
          // from an earlier attempt: give the webhook ~15 s before believing it.
          if (order.payment_status === 'failed' && (stripeStatus !== null || attempt >= 5)) break;

          // Still pending: wait and retry.
          if (attempt < maxAttempts - 1) {
            await new Promise((r) => setTimeout(r, 3000));
          }
        }
      } catch (err: any) {
        console.error("Error fetching order:", err);
        if (cancelled) return;
        setError(err.message || tx("حدث خطأ في جلب تفاصيل الطلب", "We could not load your order details"));
        toast({
          title: tx("خطأ", "Error"),
          description: tx("لم نتمكن من جلب تفاصيل طلبك. يرجى المحاولة مرة أخرى.", "We could not load your order details. Please try again."),
          variant: "destructive",
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
    // tx only picks the message language; a language switch must not restart the payment check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, paymentClientSecret, toast]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-primary/5 flex items-center justify-center" dir={isAr ? "rtl" : "ltr"}>
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-primary mx-auto mb-4 animate-spin" />
          <p className="text-lg text-muted-foreground">{tx("جاري تحميل تفاصيل طلبك...", "Loading your order details...")}</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !orderData) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-primary/5 flex items-center justify-center" dir={isAr ? "rtl" : "ltr"}>
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-lg mx-auto text-center">
            <Card className="bg-gradient-card border-border/50 shadow-medium p-8">
              <h1 className="text-2xl font-bold text-foreground mb-4">{tx("عذراً، حدث خطأ", "Sorry, something went wrong")}</h1>
              <p className="text-muted-foreground mb-6">
                {error || tx("لم نتمكن من العثور على طلبك. يرجى التحقق من رقم الطلب والمحاولة مرة أخرى.", "We could not find your order. Please check the order number and try again.")}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to={langPath("/")}>
                  <Button size="lg" className="bg-gradient-primary">
                    <Home className="w-5 h-5 me-2" />
                    {tx("العودة للمتجر", "Back to the store")}
                  </Button>
                </Link>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => window.open(`mailto:${CONTACT_INFO.email}`, "_blank")}
            >
              <Mail className="w-5 h-5 me-2" />
              {tx("تواصل معنا", "Contact us")}
            </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-primary/5" dir={isAr ? "rtl" : "ltr"}>
      <Header />
      <div className="container mx-auto px-4 py-8">
        
        <div className="max-w-2xl mx-auto text-center">
          
          {/* Status Icon */}
          {orderData.payment_status === 'paid' ? (
            <div className="w-24 h-24 mx-auto mb-8 bg-gradient-primary rounded-full flex items-center justify-center animate-bounce">
              <CheckCircle className="w-12 h-12 text-primary-foreground" />
            </div>
          ) : orderData.payment_status === 'failed' ? (
            <div className="w-24 h-24 mx-auto mb-8 bg-destructive/10 rounded-full flex items-center justify-center">
              <XCircle className="w-12 h-12 text-destructive" />
            </div>
          ) : (
            <div className="w-24 h-24 mx-auto mb-8 bg-primary/10 rounded-full flex items-center justify-center">
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
            </div>
          )}

          {/* Success Message */}
          <Card className="bg-gradient-card border-border/50 shadow-medium p-8 mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-4">
              {orderData.payment_status === 'paid'
                ? tx("تم تأكيد طلبك بنجاح! 🎉", "Your order is confirmed! 🎉")
                : orderData.payment_status === 'failed'
                ? tx("لم يكتمل الدفع", "Payment not completed")
                : tx("جاري تأكيد الدفع...", "Confirming your payment...")}
            </h1>

            <p className="text-xl text-muted-foreground mb-6">
              {orderData.payment_status === 'paid'
                ? tx("شكراً لك على ثقتك في سفن جرين. تم استلام طلبك وسنجهزه للشحن.", "Thank you for choosing Seven Green. We have received your order and will prepare it for shipping.")
                : orderData.payment_status === 'failed'
                ? tx("تعذّر إتمام عملية الدفع. لم يتم خصم أي مبلغ. يمكنك المحاولة مرة أخرى أو التواصل معنا.", "The payment could not be completed. You have not been charged. You can try again or contact us.")
                : tx("نتحقق من عملية الدفع لديك، قد يستغرق ذلك لحظات. لا تغلق الصفحة.", "We are checking your payment. This can take a moment. Please keep this page open.")}
            </p>

            {orderData.payment_status === 'failed' && (
              <div className="mb-6">
                <Link to={langPath('/order')}>
                  <Button size="lg" className="bg-gradient-primary">
                    <RotateCcw className="w-5 h-5 me-2" />
                    {tx("حاول الدفع مرة أخرى", "Try paying again")}
                  </Button>
                </Link>
                <p className="text-sm text-muted-foreground mt-3">
                  {tx("طلبك ومنتجاتك محفوظة. جرّب Apple Pay أو بطاقة أخرى.", "Your order and items are saved. Try Apple Pay or another card.")}
                </p>
              </div>
            )}

            {/* Order Details */}
            <div className="bg-primary/10 rounded-lg p-6 mb-6 text-start">
              <h3 className="text-lg font-bold text-foreground mb-4">{tx("تفاصيل الطلب", "Order details")}</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{tx("رقم الطلب:", "Order number:")}</span>
                  <span className="font-mono text-primary">#{orderId?.slice(-8)}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{tx("اسم العميل:", "Name:")}</span>
                  <span className="font-medium text-foreground">{orderData.customer_name}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{tx("رقم الهاتف:", "Phone:")}</span>
                  <span className="font-medium text-foreground">
                    {orderData.customer_phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{tx("العنوان:", "Address:")}</span>
                  <span className="font-medium text-foreground">{orderData.city}, {orderData.country}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{tx("المبلغ الإجمالي:", "Total:")}</span>
                  <span className="font-bold text-primary">{orderData.total_amount} {tx("ريال", "SAR")}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{tx("حالة الطلب:", "Order status:")}</span>
                  <span className={`font-medium ${
                    orderData.payment_status === 'paid'
                      ? 'text-secondary'
                      : orderData.payment_status === 'failed'
                      ? 'text-destructive'
                      : 'text-yellow-600'
                  }`}>
                    {orderData.payment_status === 'paid'
                      ? tx("مؤكد ومدفوع", "Confirmed and paid")
                      : orderData.payment_status === 'failed'
                      ? tx("فشل الدفع", "Payment failed")
                      : tx("بانتظار تأكيد الدفع...", "Waiting for payment confirmation...")}
                  </span>
                </div>
              </div>
            </div>

            {/* Next Steps */}
            <div className="grid md:grid-cols-3 gap-4 mt-8">
              <div className="text-center p-4 bg-background/30 rounded-lg">
                <Package className="w-8 h-8 text-primary mx-auto mb-2" />
                <h3 className="font-semibold text-foreground mb-1">{tx("تحضير الطلب", "Preparing your order")}</h3>
                <p className="text-sm text-muted-foreground">{tx("نجهز طلبك للشحن", "We prepare your order for shipping")}</p>
              </div>
              
              <div className="text-center p-4 bg-background/30 rounded-lg">
                <Truck className="w-8 h-8 text-primary mx-auto mb-2" />
                <h3 className="font-semibold text-foreground mb-1">{tx("الشحن", "Shipping")}</h3>
                <p className="text-sm text-muted-foreground">{tx("مجاني إلى جميع الدول التي نوصل إليها", "Free to every country we deliver to")}</p>
              </div>
              
              <div className="text-center p-4 bg-background/30 rounded-lg">
                <Phone className="w-8 h-8 text-primary mx-auto mb-2" />
                <h3 className="font-semibold text-foreground mb-1">{tx("التواصل", "Contact")}</h3>
                <p className="text-sm text-muted-foreground">{tx("نتواصل معك إذا احتجنا إلى أي تفاصيل", "We will contact you if we need any details")}</p>
              </div>
            </div>
          </Card>

          {/* Important Notes */}
          <Card className="bg-gradient-card border-border/50 shadow-medium p-6 mb-8">
            <h2 className="text-xl font-bold text-foreground mb-4">{tx("معلومات مهمة", "Good to know")}</h2>
            <div className="space-y-3 text-start">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                <p className="text-muted-foreground">{tx("مدة التوصيل التقديرية بعد الشحن: 2–5 أيام عمل داخل السعودية، و3–7 لبقية دول الخليج، و7–14 للدول الأخرى", "Estimated delivery after shipping: 2–5 business days in Saudi Arabia, 3–7 in other Gulf countries, 7–14 elsewhere")}</p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                <p className="text-muted-foreground">{tx("الشحن مجاني", "Shipping is free")}</p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                <p className="text-muted-foreground">{tx("ضمان 30 يوم أو استرداد كامل للمبلغ", "30-day guarantee or a full refund")}</p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                <p className="text-muted-foreground">{tx("يمكنك التواصل معنا في أي وقت لمتابعة طلبك", "You can contact us at any time about your order")}</p>
              </div>
            </div>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-center">
            <Link to={langPath("/")}>
              <Button size="lg" className="bg-gradient-primary hover:scale-105 transition-all duration-300">
                <Home className="w-5 h-5 me-2" />
                {tx("العودة للمتجر", "Back to the store")}
              </Button>
            </Link>
          </div>

          {/* Contact Info */}
          <div className="mt-8 p-4 bg-primary/5 rounded-lg">
            <p className="text-sm text-muted-foreground">
              {tx("في حالة وجود أي استفسارات، يمكنك التواصل معنا عبر البريد الإلكتروني", "If you have any questions, you can contact us by email")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;