/**
 * Texts of the public information pages (Arabic + English).
 *
 * Rule for editing: only write what can be shown on the product, its box or in
 * the store's own policy. No invented reviews, percentages, certificates or
 * medical promises: search and AI engines quote these pages as facts, and ad
 * platforms reject health claims.
 */
export interface QA {
  q: string;
  a: string;
}

export interface Block {
  h2: string;
  p?: string[];
  ul?: string[];
  ol?: string[];
  table?: { head: string[]; rows: string[][] };
  faq?: QA[];
}

export interface PageText {
  /** Short name used in menus, breadcrumbs and "related" links. */
  nav: string;
  title: string;
  description: string;
  h1: string;
  intro: string[];
  blocks: Block[];
}

export interface InfoPageData {
  path: string;
  updated: string;
  related: string[];
  ar: PageText;
  en: PageText;
}

const UPDATED = "2026-12-25";
const EMAIL = "support@sevensgreen.com";

/* ── Questions reused on more than one page ─────────────────────────────── */
export const COMMON_FAQ = {
  what: {
    ar: {
      q: "ما هي صابونة سفن جرين؟",
      a: "صابونة سفن جرين (Seven Green، وبالصينية 七绿) شامبو صلب على شكل قطعة خضراء مثلثة لغسل الشعر وفروة الرأس. يذكر غلافها نباتين: ورق السرو الشرقي (Cacumen Biotae) وعشبة الأوسمان أو الوسمة (Isatis indigotica).",
    },
    en: {
      q: "What is Seven Green soap?",
      a: "Seven Green soap (七绿 in Chinese) is a solid shampoo: a green, triangular bar for washing the hair and scalp. Its box names two plants: Platycladus orientalis leaf (Cacumen Biotae) and usman grass, also called woad (Isatis indigotica).",
    },
  },
  hairLoss: {
    ar: {
      q: "هل صابونة سفن جرين تعالج تساقط الشعر؟",
      a: "لا، هي منتج تجميلي لتنظيف الشعر وفروة الرأس وليست علاجًا طبيًا. فروة الرأس النظيفة جزء من العناية الجيدة بالشعر، لكن إن كان التساقط ملحوظًا أو مفاجئًا فالأفضل مراجعة طبيب جلدية لمعرفة السبب.",
    },
    en: {
      q: "Does Seven Green soap stop hair loss?",
      a: "No. It is a cosmetic cleanser for the hair and scalp, not a medical treatment. A clean scalp is part of good hair care, but if you notice heavy or sudden shedding, see a dermatologist to find the cause.",
    },
  },
  shipping: {
    ar: {
      q: "كم يستغرق التوصيل وكم تكلفته؟",
      a: "الشحن مجاني لجميع الدول التي نوصل إليها. بعد شحن الطلب يستغرق التوصيل تقديريًا 2–5 أيام عمل داخل السعودية، و3–7 أيام عمل لبقية دول الخليج، و7–14 يوم عمل للدول الأخرى.",
    },
    en: {
      q: "How long does delivery take and what does it cost?",
      a: "Shipping is free to every country we deliver to. Once an order has shipped, delivery takes an estimated 2–5 business days in Saudi Arabia, 3–7 business days in the other Gulf countries and 7–14 business days elsewhere.",
    },
  },
  payment: {
    ar: {
      q: "ما طرق الدفع المتاحة؟",
      a: "تدفع ببطاقات فيزا وماستركارد عبر Stripe، أو بآبل باي وجوجل باي على الأجهزة التي تدعمهما. لا يتوفر الدفع عند الاستلام. يمكن عرض السعر بعملتك، لكن الخصم يتم بالريال السعودي.",
    },
    en: {
      q: "Which payment methods can I use?",
      a: "You can pay through Stripe with Visa and Mastercard, and with Apple Pay or Google Pay on devices that support them. Cash on delivery is not available. Prices can be shown in your currency, but you are charged in Saudi riyals (SAR).",
    },
  },
  returns: {
    ar: {
      q: "هل يمكنني إرجاع المنتج؟",
      a: `نعم، لدينا ضمان استرجاع خلال 30 يومًا. راسلنا على ${EMAIL} مع رقم الطلب وسنوضح لك الخطوات.`,
    },
    en: {
      q: "Can I return the product?",
      a: `Yes, we offer a 30-day return guarantee. Email ${EMAIL} with your order number and we will explain the steps.`,
    },
  },
  frequency: {
    ar: {
      q: "كم مرة أستخدم صابونة سفن جرين في الأسبوع؟",
      a: "مرتان إلى ثلاث مرات في الأسبوع تناسب أغلب الناس. إن كانت فروة رأسك دهنية فقد تحتاج إلى غسل أكثر، وإن كان شعرك جافًا فقلل عدد المرات واستخدم بلسمًا على الأطراف.",
    },
    en: {
      q: "How often should I use Seven Green soap?",
      a: "Two to three times a week suits most people. If your scalp is oily you may want to wash more often; if your hair is dry, wash less often and use a conditioner on the ends.",
    },
  },
  difference: {
    ar: {
      q: "ما الفرق بين صابونة سفن جرين وشامبو سفن جرين السائل؟",
      a: "الصابونة قطعة شامبو صلبة تُرغى باليد وتناسب السفر، والشامبو السائل عبوة 500 مل بمضخة وأسهل في التوزيع على الشعر الطويل. يحمل الاثنان اسم النباتين نفسيهما: ورق السرو الشرقي وعشبة الأوسمان.",
    },
    en: {
      q: "What is the difference between Seven Green soap and the liquid shampoo?",
      a: "The soap is a solid shampoo bar that you lather by hand and it travels well. The liquid shampoo is a 500 ml pump bottle that is easier to spread through long hair. Both are labelled with the same two plants: Platycladus orientalis leaf and usman grass.",
    },
  },
} satisfies Record<string, { ar: QA; en: QA }>;

const faqOf = (lang: "ar" | "en", ...keys: (keyof typeof COMMON_FAQ)[]): QA[] => keys.map((k) => COMMON_FAQ[k][lang]);

export const HOW_TO_STEPS = {
  ar: [
    "بلّل شعرك وفروة رأسك جيدًا بماء دافئ.",
    "افرك القطعة بين يديك حتى تتكون رغوة، أو مررها مباشرة على الشعر المبلل بضع مرات.",
    "دلّك فروة الرأس بأطراف أصابعك (لا بأظافرك) لمدة دقيقة إلى دقيقتين، ثم مرر الرغوة على طول الشعر.",
    "اشطف بالماء جيدًا حتى لا يبقى أي أثر للرغوة. إن بدا الشعر ثقيلًا فأعد الشطف وقتًا أطول.",
    "ضع بلسمًا على الأطراف إن كان شعرك طويلًا أو جافًا.",
    "اترك القطعة تجف على صحن مثقوب بعيدًا عن الماء حتى تدوم مدة أطول.",
  ],
  en: [
    "Wet your hair and scalp thoroughly with warm water.",
    "Rub the bar between your hands until it lathers, or glide it over the wet hair a few times.",
    "Massage your scalp with your fingertips (not your nails) for one to two minutes, then work the lather through the lengths.",
    "Rinse well until no lather is left. If the hair feels heavy, rinse again for longer.",
    "Use a conditioner on the ends if your hair is long or dry.",
    "Let the bar dry on a draining dish away from water so that it lasts longer.",
  ],
};

/* ── Pages ──────────────────────────────────────────────────────────────── */
export const INFO_PAGES: Record<string, InfoPageData> = {
  about: {
    path: "/about",
    updated: UPDATED,
    related: ["/products", "/original-vs-fake", "/ingredients", "/faq"],
    ar: {
      nav: "من نحن",
      title: "من نحن | متجر سفن جرين الرسمي Seven Green (七绿)",
      description: "تعرّف على سفن جرين Seven Green (七绿): ما المنتجات التي يبيعها المتجر، وكيف نشحن الطلبات، وكيف تتواصل معنا.",
      h1: "عن سفن جرين ومتجرنا",
      intro: [
        "سفن جرين (Seven Green) اسم علامة للعناية بالشعر، ويُكتب على العبوات SEVENGREEN وبالصينية 七绿 (تُنطق تشي لو). أشهر منتجاتها صابونة الشعر الخضراء المثلثة.",
        "sevensgreen.com هو متجر سفن جرين الرسمي على الإنترنت، يبيع المنتجات مباشرة للعملاء ويوصلها مجانًا إلى السعودية ودول الخليج وأكثر من مئة دولة.",
      ],
      blocks: [
        {
          h2: "ماذا نبيع؟",
          ul: [
            "صابونة الشعر سفن جرين: شامبو صلب على شكل قطعة خضراء مثلثة.",
            "شامبو سفن جرين السائل: عبوة 500 مل بمضخة.",
          ],
        },
        {
          h2: "كيف نعمل؟",
          ul: [
            "تطلب من الموقع وتدفع بالبطاقة أو آبل باي أو جوجل باي، وتتم معالجة الدفع عبر Stripe ولا نحتفظ ببيانات بطاقتك.",
            "نجهز طلبك ثم نشحنه إليك مجانًا.",
            "نصف المنتجات كما تظهر على عبواتها، ولا نقدمها على أنها علاج طبي.",
          ],
        },
        {
          h2: "كيف تتواصل معنا؟",
          p: [`راسلنا على ${EMAIL} بخصوص أي طلب أو سؤال، واذكر رقم الطلب إن وُجد لنساعدك أسرع.`],
        },
      ],
    },
    en: {
      nav: "About",
      title: "About Seven Green (七绿) – The Official Store",
      description: "What Seven Green (七绿, SEVENGREEN) is, which hair products our store sells, how we ship orders and how to contact us.",
      h1: "About Seven Green and our store",
      intro: [
        "Seven Green is a hair-care brand name. On the packaging it is written SEVENGREEN and, in Chinese, 七绿 (Qī Lǜ), which literally means “seven green”. Its best-known product is a green, triangular shampoo bar.",
        "sevensgreen.com is the official Seven Green online store. It sells the products directly to customers, with free delivery to Saudi Arabia, the Gulf and more than one hundred countries.",
      ],
      blocks: [
        {
          h2: "What we sell",
          ul: [
            "Seven Green soap: a solid shampoo in the shape of a green triangle.",
            "Seven Green liquid shampoo: a 500 ml pump bottle.",
          ],
        },
        {
          h2: "How we work",
          ul: [
            "You order on the website and pay by card, Apple Pay or Google Pay. Payments are processed by Stripe; we never store your card details.",
            "We prepare your order and ship it to you free of charge.",
            "We describe the products as they are labelled and do not present them as a medical treatment.",
          ],
        },
        {
          h2: "How to contact us",
          p: [`Email ${EMAIL} about an order or any question. Include your order number if you have one so that we can help you faster.`],
        },
      ],
    },
  },

  benefits: {
    path: "/benefits",
    updated: "2027-01-01",
    related: ["/how-to-use", "/ingredients", "/reviews", "/products"],
    ar: {
      nav: "الفوائد",
      title: "فوائد صابونة سفن جرين: ماذا تتوقع منها فعلًا؟",
      description: "فوائد صابونة سفن جرين وشامبو سفن جرين كما هي: تنظيف فروة الرأس وتخفيف الدهون ومظهر أخف للشعر، وما الذي لا تفعله.",
      h1: "ما فوائد صابونة سفن جرين للشعر؟",
      intro: [
        "تنظف صابونة سفن جرين الشعر وفروة الرأس من الدهون والأوساخ وبقايا مستحضرات التصفيف. وقد تشعر بأن شعرك أخف بعد غسله. يسهل حمل الصابونة المثلثة في السفر، ويمكنك تركها لتجف على صحن مثقوب بين الاستخدامات.",
      ],
      blocks: [
        {
          h2: "ما الذي يذكره الغلاف؟",
          p: ["تظهر على علبة الصابونة ثلاث عبارات بالصينية، وهذه ترجمتها:"],
          ul: ["التحكم في الدهون ومظهر أكثر كثافة وخفة.", "تنظيف منعش.", "مستخلصات نباتية لطيفة."],
        },
        {
          h2: "لمن تناسب؟",
          ul: [
            "لمن يفضل شامبو صلبًا بدل العبوة البلاستيكية.",
            "لأصحاب فروة الرأس العادية أو الدهنية الذين يريدون إحساسًا بالنظافة والانتعاش.",
            "لمن يسافر كثيرًا، فالقطعة الصلبة لا تنسكب.",
            "للرجال والنساء. من يفضل السائل يجد شامبو سفن جرين بعبوة 500 مل.",
          ],
        },
        {
          h2: "ما الذي لا تفعله؟",
          ul: [
            "لا تعالج تساقط الشعر ولا الصلع الوراثي، وليست دواءً.",
            "لا تضمن نمو شعر جديد أو نتيجة خلال مدة محددة.",
            "لا تغني عن مراجعة الطبيب عند وجود تساقط ملحوظ أو حكة أو التهاب.",
          ],
        },
        { h2: "أسئلة شائعة", faq: faqOf("ar", "hairLoss", "frequency", "difference") },
      ],
    },
    en: {
      nav: "Benefits",
      title: "Seven Green Soap Benefits: What to Really Expect",
      description: "Learn how the Seven Green shampoo bar cleanses the hair and scalp, what the packaging says and what to expect after washing.",
      h1: "What are the benefits of Seven Green soap for hair?",
      intro: [
        "Seven Green soap washes away oil, dirt and styling residue from the hair and scalp. Hair may feel lighter after washing. The triangular shampoo bar is easy to pack for travel. Let it dry on a draining dish between washes.",
      ],
      blocks: [
        {
          h2: "What the box says",
          p: ["The soap box carries three short phrases in Chinese. Translated, they read:"],
          ul: ["Oil control and a fuller, fluffier look.", "Refreshing clean.", "Gentle plant extracts."],
        },
        {
          h2: "Who it suits",
          ul: [
            "People who prefer a solid shampoo to a plastic bottle.",
            "Normal or oily scalps that need a clean, fresh feeling.",
            "Frequent travellers: a solid bar cannot spill.",
            "Men and women. If you prefer a liquid, Seven Green shampoo comes in a 500 ml bottle.",
          ],
        },
        {
          h2: "What it does not do",
          ul: [
            "It does not treat hair loss or hereditary baldness and it is not a medicine.",
            "It does not guarantee new hair growth or a result within a set time.",
            "It does not replace a doctor if you have heavy shedding, itching or inflammation.",
          ],
        },
        { h2: "Common questions", faq: faqOf("en", "hairLoss", "frequency", "difference") },
      ],
    },
  },

  ingredients: {
    path: "/ingredients",
    updated: UPDATED,
    related: ["/benefits", "/original-vs-fake", "/how-to-use", "/products"],
    ar: {
      nav: "المكونات",
      title: "مكونات صابونة سفن جرين: السرو الشرقي وعشبة الأوسمان",
      description: "ما النباتات المذكورة على غلاف صابونة وشامبو سفن جرين؟ ورق السرو الشرقي (Cacumen Biotae) وعشبة الأوسمان (Isatis indigotica)، وكيف تقرأ قائمة المكونات.",
      h1: "مكونات سفن جرين",
      intro: [
        "يحمل غلاف صابونة سفن جرين الاسم الإنجليزي Cacumen Biotae Isatis Indigotica Shampoo Bar، أي «قطعة شامبو بورق السرو الشرقي وعشبة الأوسمان». وهما النباتان المذكوران أيضًا على عبوة الشامبو السائل.",
      ],
      blocks: [
        {
          h2: "النباتان المذكوران على العبوة",
          table: {
            head: ["النبات", "الاسم العلمي", "نبذة"],
            rows: [
              [
                "ورق السرو الشرقي (侧柏叶)",
                "Platycladus orientalis، ويسمى الورق Cacumen Biotae أو Cacumen Platycladi",
                "شجرة دائمة الخضرة موطنها شرق آسيا. لأوراقها تاريخ طويل في وصفات غسل الشعر التقليدية في الصين. وهو غير السرو الشائع في منطقة البحر المتوسط.",
              ],
              [
                "عشبة الأوسمان، وتعرف بالوسمة (乌斯曼草)",
                "Isatis indigotica / Isatis tinctoria",
                "نبات ورقي كان يُستخرج منه الصباغ الأزرق. تستخدمه نساء آسيا الوسطى تقليديًا للحواجب والشعر.",
              ],
            ],
          },
        },
        {
          h2: "ماذا يعني هذا لك؟",
          p: [
            "الاستخدام التقليدي للنبات ليس دليلًا طبيًا على أنه يوقف التساقط أو ينبت الشعر. نذكره لأنه أصل اسم المنتج.",
            "مثل أي شامبو، يحتوي المنتج على مكونات تنظيف إلى جانب المستخلصات النباتية، ولذلك لا نصفه بأنه «طبيعي 100%» أو «خالٍ من الكيماويات».",
          ],
        },
        {
          h2: "إن كنت تعاني من حساسية",
          ul: [
            "اقرأ قائمة المكونات الكاملة المطبوعة على العبوة قبل الاستخدام، فهي المرجع النهائي.",
            "جرّب كمية صغيرة على باطن الذراع وانتظر 24 ساعة.",
            "توقف عن الاستخدام إذا ظهر احمرار أو حكة، وتجنب ملامسة العينين.",
            `يمكنك أن تطلب منا صورة الملصق الحالي قبل الشراء على ${EMAIL}.`,
          ],
        },
      ],
    },
    en: {
      nav: "Ingredients",
      title: "Seven Green Soap Ingredients: Cacumen Biotae & Usman Grass",
      description: "The plants named on Seven Green soap and shampoo: Platycladus orientalis leaf (Cacumen Biotae) and usman grass (Isatis indigotica), and how to read the label.",
      h1: "Seven Green ingredients",
      intro: [
        "The box of Seven Green soap carries the English name “Cacumen Biotae Isatis Indigotica Shampoo Bar”: a shampoo bar with Platycladus orientalis leaf and usman grass. The same two plants are named on the bottle of the liquid shampoo.",
      ],
      blocks: [
        {
          h2: "The two plants on the label",
          table: {
            head: ["Plant", "Botanical name", "Background"],
            rows: [
              [
                "Oriental arborvitae leaf (侧柏叶)",
                "Platycladus orientalis; the leaf is called Cacumen Biotae or Cacumen Platycladi",
                "An evergreen tree native to East Asia. Its leaves have a long history in traditional Chinese hair-washing recipes. It is not the Mediterranean cypress.",
              ],
              [
                "Usman grass, also called woad (乌斯曼草)",
                "Isatis indigotica / Isatis tinctoria",
                "A leafy plant once grown for blue dye. Women in Central Asia traditionally use it on eyebrows and hair.",
              ],
            ],
          },
        },
        {
          h2: "What this means for you",
          p: [
            "Traditional use of a plant is not medical proof that it stops shedding or regrows hair. We mention it because it explains the product’s name.",
            "Like any shampoo, the product contains cleansing ingredients alongside the plant extracts, so we do not describe it as “100% natural” or “chemical-free”.",
          ],
        },
        {
          h2: "If you have allergies",
          ul: [
            "Read the full ingredient list printed on the pack before use; it is the final reference.",
            "Try a small amount on your inner arm and wait 24 hours.",
            "Stop using it if you notice redness or itching, and avoid contact with the eyes.",
            `You can ask us for a photo of the current label before you buy: ${EMAIL}.`,
          ],
        },
      ],
    },
  },

  "how-to-use": {
    path: "/how-to-use",
    updated: UPDATED,
    related: ["/benefits", "/compare", "/faq", "/products"],
    ar: {
      nav: "طريقة الاستخدام",
      title: "طريقة استخدام صابونة سفن جرين للشعر خطوة بخطوة",
      description: "كيف تستخدم صابونة سفن جرين على الشعر في 6 خطوات، وكم مرة في الأسبوع، وكيف تحفظها لتدوم، مع طريقة استخدام الشامبو السائل.",
      h1: "طريقة استخدام صابونة سفن جرين",
      intro: ["تُستخدم صابونة سفن جرين مثل الشامبو: رغوة على شعر مبلل، ثم تدليك لفروة الرأس دقيقة إلى دقيقتين، ثم شطف جيد. مرتان إلى ثلاث مرات أسبوعيًا تكفي أغلب الناس."],
      blocks: [
        { h2: "خطوات استخدام الصابونة", ol: HOW_TO_STEPS.ar },
        {
          h2: "طريقة استخدام شامبو سفن جرين السائل",
          ol: [
            "بلّل شعرك جيدًا.",
            "اضغط المضخة مرة إلى مرتين حسب طول شعرك وافرك الشامبو بين يديك.",
            "دلّك فروة الرأس دقيقة إلى دقيقتين ثم اشطف جيدًا.",
          ],
        },
        {
          h2: "نصائح تجعل النتيجة أفضل",
          ul: [
            "أول مرة تستخدم فيها شامبو صلبًا قد تشعر أن شعرك مختلف، وغالبًا يكفي شطف أطول.",
            "اقطع الصابونة نصفين إن أردت أن تبقى قطعة جافة بينما تستخدم الأخرى.",
            "إن دخلت الرغوة في عينيك فاشطفهما بماء نظيف.",
            "توقف عن الاستخدام إذا شعرت بحكة أو تهيج.",
          ],
        },
        { h2: "أسئلة شائعة", faq: faqOf("ar", "frequency", "difference") },
      ],
    },
    en: {
      nav: "How to use",
      title: "How to Use Seven Green Soap on Hair: Step by Step",
      description: "How to use the Seven Green shampoo bar in 6 steps, how many times a week, how to make the bar last, and how to use the liquid shampoo.",
      h1: "How to use Seven Green soap",
      intro: ["Use Seven Green soap like a shampoo: lather it on wet hair, massage the scalp for one to two minutes and rinse well. Two to three times a week is enough for most people."],
      blocks: [
        { h2: "How to use the soap bar", ol: HOW_TO_STEPS.en },
        {
          h2: "How to use the liquid shampoo",
          ol: [
            "Wet your hair thoroughly.",
            "Press the pump once or twice, depending on the length of your hair, and rub the shampoo between your hands.",
            "Massage your scalp for one to two minutes, then rinse well.",
          ],
        },
        {
          h2: "Tips for a better result",
          ul: [
            "Hair can feel different the first time you use a solid shampoo. A longer rinse usually solves it.",
            "Cut the bar in half if you want one piece to stay dry while you use the other.",
            "If lather gets into your eyes, rinse them with clean water.",
            "Stop using it if you feel itching or irritation.",
          ],
        },
        { h2: "Common questions", faq: faqOf("en", "frequency", "difference") },
      ],
    },
  },

  reviews: {
    path: "/reviews",
    updated: UPDATED,
    related: ["/benefits", "/original-vs-fake", "/how-to-use", "/products"],
    ar: {
      nav: "تقييم المنتج",
      title: "تقييم صابونة سفن جرين: المميزات والعيوب قبل الشراء",
      description: "مراجعة صابونة سفن جرين: لمن تناسب ولمن لا تناسب، مميزاتها وعيوبها، وكيف تقرأ آراء العملاء وتجارب سفن جرين بحذر قبل الشراء.",
      h1: "تقييم صابونة سفن جرين: المميزات والعيوب",
      intro: [
        "كتب المتجر هذه المراجعة ليساعدك على القرار، وهي ليست تقييمًا مستقلًا. باختصار: سفن جرين شامبو صلب جيد لمن يريد غسلًا منعشًا وقطعة سهلة الحمل، وليس مناسبًا لمن يبحث عن علاج لتساقط الشعر.",
      ],
      blocks: [
        {
          h2: "المميزات والعيوب",
          table: {
            head: ["المميزات", "العيوب"],
            rows: [
              ["قطعة صلبة لا تنسكب في السفر", "تحتاج إلى صحن جاف وإلا ذابت بسرعة"],
              ["تنظيف منعش يناسب فروة الرأس العادية والدهنية", "قد يحتاج الشعر الجاف أو الطويل إلى بلسم بعدها"],
              ["متوفرة أيضًا بشكل سائل 500 مل", "كتابة العبوة معظمها بالصينية"],
              ["شحن مجاني", "لا يتوفر الدفع عند الاستلام"],
            ],
          },
        },
        {
          h2: "كيف تقرأ تجارب سفن جرين على الإنترنت؟",
          ul: [
            "احذر من صور «قبل وبعد» التي تعد بشعر جديد خلال أسابيع، فالإضاءة وتصفيف الشعر يغيران الصورة كثيرًا.",
            "ابحث عن تجربة تذكر نوع الشعر ومدة الاستخدام والعيوب أيضًا، لا المديح فقط.",
            "تأكد أن التجربة عن المنتج نفسه، فهناك قطع خضراء مثلثة كثيرة بأسماء أخرى.",
          ],
        },
        {
          h2: "شاركنا تجربتك",
          p: [`اشتريت من متجرنا؟ أرسل رأيك مع رقم الطلب إلى ${EMAIL}. لا ننشر هنا إلا آراء مرتبطة بطلبات حقيقية وبموافقة أصحابها.`],
        },
        { h2: "أسئلة قبل الشراء", faq: faqOf("ar", "hairLoss", "shipping", "returns") },
      ],
    },
    en: {
      nav: "Product review",
      title: "Seven Green Soap Review: Pros, Cons and Who It Suits",
      description: "A plain review of Seven Green soap: who it suits, its pros and cons, what to expect, and how to read online reviews before you buy.",
      h1: "Seven Green soap review: pros and cons",
      intro: [
        "This review is written by the store to help you decide; it is not an independent test. In short: Seven Green is a good solid shampoo if you want a fresh clean in a bar that travels well. It is the wrong product if you are looking for a hair-loss treatment.",
      ],
      blocks: [
        {
          h2: "Pros and cons",
          table: {
            head: ["Pros", "Cons"],
            rows: [
              ["Solid bar that cannot spill when you travel", "Needs a dry dish, otherwise it dissolves quickly"],
              ["Fresh clean that suits normal and oily scalps", "Dry or long hair may need a conditioner afterwards"],
              ["Also available as a 500 ml liquid", "Most of the text on the pack is in Chinese"],
              ["Free shipping", "No cash on delivery"],
            ],
          },
        },
        {
          h2: "How to read Seven Green reviews online",
          ul: [
            "Be careful with before-and-after photos that promise new hair in weeks: lighting and styling change a picture a lot.",
            "Look for reviews that mention hair type, length of use and drawbacks, not only praise.",
            "Check that the review is about this product. Many green triangular bars are sold under other names.",
          ],
        },
        {
          h2: "Tell us about yours",
          p: [`Bought from our store? Send your opinion with your order number to ${EMAIL}. We only publish opinions that belong to real orders, with the customer’s permission.`],
        },
        { h2: "Questions before you buy", faq: faqOf("en", "hairLoss", "shipping", "returns") },
      ],
    },
  },

  "original-vs-fake": {
    path: "/original-vs-fake",
    updated: UPDATED,
    related: ["/ingredients", "/reviews", "/about", "/products"],
    ar: {
      nav: "الأصلي والمقلد",
      title: "صابونة سفن جرين الأصلية والمقلدة: كيف تفرق بينهما؟",
      description: "كيف تعرف صابونة سفن جرين الأصلية؟ شكل العلبة والكتابة عليها ولون القطعة، وعلامات تستدعي الحذر قبل الشراء.",
      h1: "كيف تميّز صابونة سفن جرين الأصلية من المقلدة؟",
      intro: [
        "طابق ثلاثة أشياء: علبة مثلثة خضراء داكنة عليها NATURE وSEVEN GREEN، والاسم الصيني 侧柏叶乌斯曼草洗发皂 في وسطها، وقطعة خضراء مثلثة بحواف مستديرة. إن اختلف أكثر من واحد منها فاسأل البائع قبل الاستخدام.",
      ],
      blocks: [
        {
          h2: "كيف يبدو المنتج الذي نبيعه؟",
          table: {
            head: ["الجزء", "ما تراه"],
            rows: [
              ["علبة الصابونة", "مثلثة، خضراء داكنة، وعلى أضلاعها كلمتا NATURE وSEVEN GREEN بلون ذهبي"],
              ["وسط العلبة", "شعار دائري وتحته الاسم الصيني 侧柏叶乌斯曼草洗发皂"],
              ["الاسم الإنجليزي", "Cacumen Biotae Isatis Indigotica Shampoo Bar"],
              ["القطعة", "مثلثة بحواف مستديرة، خضراء وفيها نقاط نباتية دقيقة"],
              ["الشامبو السائل", "عبوة خضراء داكنة بمضخة خضراء فاتحة، وعلى الملصق 侧柏叶乌斯曼草洗发水 و500 مل"],
            ],
          },
        },
        {
          h2: "علامات تستدعي الحذر",
          ul: [
            "علبة بلا اسم SEVEN GREEN أو باسم مشابه بحروف مختلفة.",
            "طباعة مشوشة، أو علبة مفتوحة، أو بدون تاريخ إنتاج.",
            "بائع لا يعرض صورًا حقيقية للعبوة ولا وسيلة تواصل ولا طريقة لاسترجاع المبلغ.",
            "وعود طبية مثل «يعالج الصلع خلال أسابيع».",
          ],
        },
        {
          h2: "تنبيه مهم",
          p: [
            "قد تغير الشركة تصميم العبوة أو درجة اللون بين دفعة وأخرى، فالاختلاف البسيط وحده لا يعني أن المنتج مقلد.",
            `إن اشتريت من متجرنا وشككت في المنتج فأرسل صورة العلبة من كل الجهات مع رقم الطلب إلى ${EMAIL}.`,
          ],
        },
        { h2: "أسئلة شائعة", faq: faqOf("ar", "what", "returns") },
      ],
    },
    en: {
      nav: "Original vs fake",
      title: "Seven Green Soap Original vs Fake: How to Check Yours",
      description: "How to recognise original Seven Green soap: the box, the text on it and the bar itself, plus warning signs to check before you buy.",
      h1: "Seven Green soap: original vs fake",
      intro: [
        "Check three things: a dark-green triangular box with NATURE and SEVEN GREEN on its sides, the Chinese name 侧柏叶乌斯曼草洗发皂 in the middle, and a green triangular bar with rounded edges. If more than one of these is different, ask the seller before you use it.",
      ],
      blocks: [
        {
          h2: "What the product we sell looks like",
          table: {
            head: ["Part", "What you see"],
            rows: [
              ["Soap box", "Triangular, dark green, with NATURE and SEVEN GREEN in gold along the sides"],
              ["Middle of the box", "A round logo with the Chinese name 侧柏叶乌斯曼草洗发皂 below it"],
              ["English name", "Cacumen Biotae Isatis Indigotica Shampoo Bar"],
              ["The bar", "A triangle with rounded edges, green with fine plant specks"],
              ["Liquid shampoo", "Dark-green bottle with a light-green pump; the label reads 侧柏叶乌斯曼草洗发水 and 500 ml"],
            ],
          },
        },
        {
          h2: "Warning signs",
          ul: [
            "A box without the name SEVEN GREEN, or with a similar name spelled differently.",
            "Blurred printing, an opened box or no production date.",
            "A seller who shows no real photos of the pack, no contact details and no way to get a refund.",
            "Medical promises such as “cures baldness in weeks”.",
          ],
        },
        {
          h2: "Please note",
          p: [
            "The manufacturer may change the design or shade between batches, so a small difference alone does not prove that a product is fake.",
            `If you bought from our store and have doubts, email photos of every side of the box with your order number to ${EMAIL}.`,
          ],
        },
        { h2: "Common questions", faq: faqOf("en", "what", "returns") },
      ],
    },
  },

  compare: {
    path: "/compare",
    updated: "2027-01-01",
    related: ["/how-to-use", "/ingredients", "/reviews", "/products"],
    ar: {
      nav: "صابونة أم شامبو؟",
      title: "صابونة سفن جرين أم الشامبو السائل؟ مقارنة واضحة",
      description: "الفرق بين صابونة سفن جرين الصلبة وشامبو سفن جرين السائل 500 مل: طريقة الاستخدام والسفر والشعر الطويل، وأيهما تختار.",
      h1: "صابونة سفن جرين أم الشامبو السائل؟",
      intro: ["يسهل حمل صابونة سفن جرين في السفر لأنها صلبة ولا تنسكب. أما الشامبو السائل فيسهل توزيعه على الشعر الطويل، وتناسب عبوته المزودة بمضخة الاستخدام العائلي."],
      blocks: [
        {
          h2: "جدول المقارنة",
          table: {
            head: ["", "صابونة سفن جرين", "شامبو سفن جرين السائل"],
            rows: [
              ["الشكل", "قطعة صلبة مثلثة", "سائل أخضر في عبوة بمضخة"],
              ["الحجم", "قطعة واحدة", "500 مل"],
              ["النباتات على الغلاف", "السرو الشرقي والأوسمان", "السرو الشرقي والأوسمان"],
              ["السفر", "لا تنسكب وتناسب حقيبة اليد", "أكبر من الحد المسموح للسوائل في حقيبة اليد بالطائرة"],
              ["الشعر الطويل", "يحتاج إلى وقت أطول للرغوة", "أسهل في التوزيع"],
              ["الحفظ", "على صحن جاف مثقوب", "في أي مكان"],
            ],
          },
        },
        { h2: "أسئلة شائعة", faq: faqOf("ar", "difference", "frequency") },
      ],
    },
    en: {
      nav: "Bar or liquid?",
      title: "Seven Green Shampoo Bar vs Liquid Shampoo: Which to Choose",
      description: "The difference between the Seven Green shampoo bar and the 500 ml liquid shampoo: use, travel, long hair, and which one to choose.",
      h1: "Seven Green shampoo bar or liquid shampoo?",
      intro: ["The solid shampoo bar travels well because it cannot spill. The liquid shampoo spreads easily through long hair and comes in a pump bottle that’s convenient for a shared bathroom."],
      blocks: [
        {
          h2: "Side by side",
          table: {
            head: ["", "Seven Green soap bar", "Seven Green liquid shampoo"],
            rows: [
              ["Form", "Solid triangular bar", "Green liquid in a pump bottle"],
              ["Size", "One bar", "500 ml (16.91 fl oz)"],
              ["Plants on the label", "Platycladus orientalis leaf and usman grass", "Platycladus orientalis leaf and usman grass"],
              ["Travel", "Cannot spill; fits hand luggage", "Larger than the liquid limit for aircraft hand luggage"],
              ["Long hair", "Takes longer to lather", "Easier to spread"],
              ["Storage", "On a dry, draining dish", "Anywhere"],
            ],
          },
        },
        { h2: "Common questions", faq: faqOf("en", "difference", "frequency") },
      ],
    },
  },

  faq: {
    path: "/faq",
    updated: UPDATED,
    related: ["/how-to-use", "/original-vs-fake", "/ingredients", "/products"],
    ar: {
      nav: "الأسئلة الشائعة",
      title: "أسئلة شائعة عن صابونة وشامبو سفن جرين",
      description: "إجابات واضحة عن سفن جرين: ما هي، وهل تعالج التساقط، وكم مرة تُستخدم، وطرق الدفع ومدة التوصيل والاسترجاع.",
      h1: "الأسئلة الشائعة عن سفن جرين",
      intro: [`إن لم تجد إجابتك هنا فراسلنا على ${EMAIL}.`],
      blocks: [
        {
          h2: "عن المنتج",
          faq: [
            ...faqOf("ar", "what", "hairLoss", "difference", "frequency"),
            {
              q: "هل تناسب الشعر المصبوغ؟",
              a: "أي شامبو قد يخفف اللون مع كثرة الغسل. جرّبها على خصلة صغيرة أولًا، وإن كنت أجريت صبغة أو فردًا حديثًا فاسأل مصفف شعرك.",
            },
            {
              q: "هل هي مناسبة للأطفال أو الحامل؟",
              a: "المنتج مخصص للبالغين. لا نملك اختبارات خاصة بالأطفال أو الحمل، لذلك استشر الطبيب أولًا.",
            },
            {
              q: "هل هي حلال أو خالية من الكبريتات؟",
              a: `لا نعلن ذلك لأننا لا نملك شهادة تثبته. قائمة المكونات المطبوعة على العبوة هي المرجع، ويمكنك طلب صورتها على ${EMAIL}.`,
            },
          ],
        },
        { h2: "عن الطلب والتوصيل", faq: faqOf("ar", "shipping", "payment", "returns") },
      ],
    },
    en: {
      nav: "FAQ",
      title: "Seven Green Soap & Shampoo: Frequently Asked Questions",
      description: "Clear answers about Seven Green: what it is, whether it stops hair loss, how often to use it, payment methods, delivery time and returns.",
      h1: "Seven Green: frequently asked questions",
      intro: [`If your question is not here, email ${EMAIL}.`],
      blocks: [
        {
          h2: "About the product",
          faq: [
            ...faqOf("en", "what", "hairLoss", "difference", "frequency"),
            {
              q: "Is it suitable for coloured hair?",
              a: "Any shampoo can fade colour with frequent washing. Try it on a small strand first, and ask your hairdresser if you recently coloured or straightened your hair.",
            },
            {
              q: "Is it suitable for children or during pregnancy?",
              a: "The product is meant for adults. We have no tests specific to children or pregnancy, so please ask a doctor first.",
            },
            {
              q: "Is it halal or sulfate-free?",
              a: `We do not claim this because we have no certificate that proves it. The ingredient list printed on the pack is the reference; you can ask for a photo of it at ${EMAIL}.`,
            },
          ],
        },
        { h2: "Ordering and delivery", faq: faqOf("en", "shipping", "payment", "returns") },
      ],
    },
  },
};

export const navLabel = (path: string, language: "ar" | "en"): string => {
  if (path === "/") return language === "ar" ? "الرئيسية" : "Home";
  if (path === "/products") return language === "ar" ? "المنتجات" : "Products";
  return Object.values(INFO_PAGES).find((p) => p.path === path)?.[language].nav ?? path;
};

/* ── Home page text ─────────────────────────────────────────────────────── */
export const HOME = {
  ar: {
    title: "متجر سفن جرين الرسمي | صابونة الشعر والشامبو السائل",
    description:
      "اطلب صابونة سفن جرين الأصلية للشعر أو شامبو سفن جرين السائل 500 مل من المتجر الرسمي. قارن بين المنتجين وتعرّف على المكونات وطريقة الاستخدام. الشحن مجاني.",
    aboutTitle: "ما هي سفن جرين؟",
    about: [
      "سفن جرين (Seven Green أو 七绿) اشتهرت بصابونة الشعر الخضراء المثلثة. وهي شامبو صلب يُفرك على الشعر المبلل حتى تتكوّن رغوة ثم يُشطف بالماء. يذكر غلافها ورق السرو الشرقي وعشبة الأوسمان، وهما من النباتات المستخدمة تقليديًا في غسل الشعر في آسيا.",
      "يتوفر في المتجر شكلان: الصابونة الصلبة، والشامبو السائل بعبوة 500 مل. كلاهما لتنظيف الشعر وفروة الرأس والعناية اليومية، وليس علاجًا طبيًا لتساقط الشعر.",
    ],
    guides: "أدلة تساعدك قبل الشراء",
    faqTitle: "أسئلة شائعة",
  },
  en: {
    title: "Seven Green Official Store | Original Herbal Soap & Shampoo",
    description:
      "Shop the original Seven Green shampoo bar and 500 ml liquid shampoo at the official store. Compare ingredients, prices and how to use each. Free shipping.",
    aboutTitle: "What is Seven Green?",
    about: [
      "Seven Green (七绿, SEVENGREEN) is best known for its green, triangular hair soap: a solid shampoo that you lather on wet hair and rinse out like any other shampoo. The box names Platycladus orientalis leaf (Cacumen Biotae) and usman grass, two plants traditionally used for washing hair in Asia.",
      "The store offers two forms: the solid shampoo bar and a 500 ml liquid shampoo. Both are for cleansing the hair and scalp in everyday care; neither is a medical treatment for hair loss.",
    ],
    guides: "Guides to read before you buy",
    faqTitle: "Common questions",
  },
};

export const homeFaq = (language: "ar" | "en"): QA[] => faqOf(language, "what", "hairLoss", "shipping", "payment", "returns");

export const PRODUCTS_PAGE = {
  ar: {
    title: "منتجات سفن جرين: صابونة الشعر والشامبو السائل | الأسعار",
    description: "متجر سفن جرين الرسمي: اشترِ صابونة الشعر وشامبو سفن جرين السائل 500 مل. الأسعار الحالية وحالة التوفر مع شحن مجاني ودفع آمن.",
    h1: "منتجات سفن جرين",
    intro: "صابونة شعر صلبة وشامبو سائل بورق السرو الشرقي وعشبة الأوسمان. الشحن مجاني.",
  },
  en: {
    title: "Seven Green Products: Soap Bar & Liquid Shampoo | Prices",
    description: "Seven Green official store: buy Seven Green soap (shampoo bar) and the 500 ml Seven Green liquid shampoo. Current prices and availability, free shipping and secure payment.",
    h1: "Seven Green products",
    intro: "A solid hair soap and a liquid shampoo with Platycladus leaf and usman grass. Shipping is free.",
  },
};
