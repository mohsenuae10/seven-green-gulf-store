import { SOAP_ID } from "@/seo/config";
import ProductLanding, { type LandingText } from "./ProductLanding";

const texts: Record<"ar" | "en", LandingText> = {
  ar: {
    headline: "صابونة الشعر سفن جرين",
    subheadline: "شامبو صلب بورق السرو الشرقي وعشبة الأوسمان. ينظف فروة الرأس ويترك الشعر خفيفًا ومنتعشًا بعد الغسل.",
    pointsTitle: "لماذا يختارها الناس؟",
    points: [
      { title: "غسل منعش", text: "ترغى على الشعر المبلل وتزيل الدهون وبقايا مستحضرات التصفيف." },
      { title: "سهلة في السفر", text: "قطعة صلبة لا تنسكب في الحقيبة." },
      { title: "بلا عبوة بلاستيكية", text: "شامبو في علبة صغيرة بدل زجاجة كبيرة." },
      { title: "للرجال والنساء", text: "تناسب فروة الرأس العادية والدهنية. للشعر الجاف استخدم بعدها بلسمًا." },
    ],
    closing: "اطلب صابونتك الآن والشحن علينا.",
  },
  en: {
    headline: "Seven Green soap – solid shampoo bar",
    subheadline: "A shampoo bar with Platycladus leaf and usman grass. It cleanses the scalp and leaves hair feeling light and fresh.",
    pointsTitle: "Why people choose it",
    points: [
      { title: "A fresh wash", text: "Lathers on wet hair and removes oil and styling residue." },
      { title: "Easy to travel with", text: "A solid bar cannot spill in your bag." },
      { title: "No plastic bottle", text: "A shampoo in a small box instead of a large bottle." },
      { title: "For men and women", text: "Suits normal and oily scalps. For dry hair, follow with a conditioner." },
    ],
    closing: "Order your bar now. Shipping is on us.",
  },
};

const SoapLanding = () => <ProductLanding productId={SOAP_ID} path="/lp/soap" texts={texts} />;

export default SoapLanding;
