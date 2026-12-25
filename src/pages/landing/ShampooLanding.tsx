import { SHAMPOO_ID } from "@/seo/config";
import ProductLanding, { type LandingText } from "./ProductLanding";

const texts: Record<"ar" | "en", LandingText> = {
  ar: {
    headline: "شامبو سفن جرين السائل 500 مل",
    subheadline: "شامبو أخضر بورق السرو الشرقي وعشبة الأوسمان في عبوة بمضخة. ينظف الشعر وفروة الرأس بسهولة، حتى الشعر الطويل.",
    pointsTitle: "لماذا يختاره الناس؟",
    points: [
      { title: "سهل التوزيع", text: "سائل يصل إلى فروة الرأس بسهولة في الشعر الطويل والكثيف." },
      { title: "عبوة 500 مل بمضخة", text: "ضغطة أو ضغطتان تكفيان الغسلة، وتناسب استخدام أكثر من شخص." },
      { title: "غسل منعش", text: "يزيل الدهون وبقايا مستحضرات التصفيف." },
      { title: "للرجال والنساء", text: "للشعر الجاف أو المجعد استخدم بعده بلسمًا على الأطراف." },
    ],
    closing: "اطلب عبوتك الآن والشحن علينا.",
  },
  en: {
    headline: "Seven Green liquid shampoo, 500 ml",
    subheadline: "A green shampoo with Platycladus leaf and usman grass in a pump bottle. It cleanses hair and scalp with ease, even long hair.",
    pointsTitle: "Why people choose it",
    points: [
      { title: "Easy to spread", text: "A liquid reaches the scalp easily through long or thick hair." },
      { title: "500 ml pump bottle", text: "One or two presses are enough for a wash, and several people can share it." },
      { title: "A fresh wash", text: "Removes oil and styling residue." },
      { title: "For men and women", text: "For dry or curly hair, follow with a conditioner on the ends." },
    ],
    closing: "Order your bottle now. Shipping is on us.",
  },
};

const ShampooLanding = () => <ProductLanding productId={SHAMPOO_ID} path="/lp/shampoo" texts={texts} />;

export default ShampooLanding;
