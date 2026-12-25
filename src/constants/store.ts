import type {
  CategoryMeta,
  CurrencyCode,
  PromoCodeDef,
  SizeCode,
} from "@/types/store";

export const BRAND = {
  name: "SELAVA",
  wordmark: "SELAVA",
  tagline: "Architectural shirting, cut to move.",
  subline: "Independent shirt house & design portfolio — small-batch woven garments.",
  email: "atelier@selava-example.com",
  instagram: "@selava.shirting",
  location: "Jaipur · Studio 04 (Placeholder)",
  hours: "Mon–Fri, 10:00–18:00 IST (Placeholder)",
};

export const SIZES: SizeCode[] = ["XS", "S", "M", "L", "XL", "XXL"];

export const CATEGORIES: CategoryMeta[] = [
  {
    slug: "poplin",
    label: "Poplin & Dress",
    shortLabel: "Poplin",
    headline: "POPLIN",
    description:
      "Crisp two-ply cotton and silk-cotton dress shirts with sculpted collars, French seams, and luminous mother-of-pearl buttons.",
  },
  {
    slug: "linen",
    label: "Linen & Resort",
    shortLabel: "Linen",
    headline: "LINEN",
    description:
      "Stone-washed Belgian flax and open-weave slub popovers cut boxy for effortless airflow and quiet drape.",
  },
  {
    slug: "overshirts",
    label: "Overshirts",
    shortLabel: "Overshirts",
    headline: "OVERSHIRTS",
    description:
      "Structured heavyweight twill and dry-hand gabardine layers engineered to bridge crisp shirting and soft tailoring.",
  },
  {
    slug: "oxford",
    label: "Oxford & Casual",
    shortLabel: "Oxford",
    headline: "OXFORD",
    description:
      "Enzyme-washed and yarn-dyed bengal stripe oxfords with dropped shoulders and durable everyday construction.",
  },
];

export const PROMO_CODES: PromoCodeDef[] = [
  { code: "SELAVA10", label: "10% off your order", discountPercent: 10 },
  {
    code: "ATELIER15",
    label: "15% off orders over $180",
    discountPercent: 15,
    minSubtotalUsd: 180,
  },
  { code: "FREESHIP", label: "Complimentary express shipping", freeShipping: true },
];

export const FREE_SHIPPING_THRESHOLD_USD = 150;
export const FREE_SHIPPING_THRESHOLD_INR = 12000;
export const FLAT_SHIPPING_USD = 12;
export const FLAT_SHIPPING_INR = 490;
export const MONOGRAM_FEE_USD = 12;
export const MONOGRAM_FEE_INR = 950;

export function findPromo(raw: string): PromoCodeDef | undefined {
  const code = raw.trim().toUpperCase();
  return PROMO_CODES.find((p) => p.code === code);
}

export function calculateTotals(
  subtotalUsd: number,
  subtotalInr: number,
  promoCodeRaw?: string
) {
  const promo = promoCodeRaw ? findPromo(promoCodeRaw) : undefined;
  const eligible =
    promo &&
    (!promo.minSubtotalUsd || subtotalUsd >= promo.minSubtotalUsd);

  const discountUsd =
    eligible && promo.discountPercent
      ? Math.round((subtotalUsd * promo.discountPercent) / 100)
      : 0;
  const discountInr =
    eligible && promo.discountPercent
      ? Math.round((subtotalInr * promo.discountPercent) / 100)
      : 0;

  const afterDiscountUsd = Math.max(0, subtotalUsd - discountUsd);
  const afterDiscountInr = Math.max(0, subtotalInr - discountInr);

  const freeShip =
    subtotalUsd === 0 ||
    afterDiscountUsd >= FREE_SHIPPING_THRESHOLD_USD ||
    Boolean(eligible && promo.freeShipping);

  const shippingUsd = freeShip ? 0 : FLAT_SHIPPING_USD;
  const shippingInr = freeShip ? 0 : FLAT_SHIPPING_INR;

  return {
    promo: eligible ? promo : undefined,
    discountUsd,
    discountInr,
    shippingUsd,
    shippingInr,
    totalUsd: afterDiscountUsd + shippingUsd,
    totalInr: afterDiscountInr + shippingInr,
  };
}

export function formatMoney(
  priceUsd: number,
  priceInr: number,
  currency: CurrencyCode
): string {
  if (currency === "INR") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(priceInr);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: priceUsd % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(priceUsd);
}

export function formatOrderDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export const SIZE_CHART = [
  { size: "XS" as SizeCode, chestCm: "100", shoulderCm: "44", lengthCm: "71", sleeveCm: "61" },
  { size: "S" as SizeCode, chestCm: "106", shoulderCm: "46", lengthCm: "73", sleeveCm: "62.5" },
  { size: "M" as SizeCode, chestCm: "112", shoulderCm: "48", lengthCm: "75", sleeveCm: "64" },
  { size: "L" as SizeCode, chestCm: "118", shoulderCm: "50", lengthCm: "77", sleeveCm: "65.5" },
  { size: "XL" as SizeCode, chestCm: "124", shoulderCm: "52", lengthCm: "79", sleeveCm: "67" },
  { size: "XXL" as SizeCode, chestCm: "130", shoulderCm: "54", lengthCm: "81", sleeveCm: "68" },
];

export const HELP_TOPICS: Record<
  string,
  {
    slug: string;
    title: string;
    word: string;
    summary: string;
    sections: { heading: string; body: string }[];
  }
> = {
  sizing: {
    slug: "sizing",
    title: "Size & Fit Guide",
    word: "SIZING",
    summary:
      "Garment measurements taken flat across the SELAVA core block. Use the fit calculator below for an instant size recommendation.",
    sections: [
      {
        heading: "How SELAVA Shirts Fit",
        body: "Poplin & Dress silhouettes follow a clean tailored straight block with subtle shoulder room. Linen & Resort and Overshirt silhouettes feature a relaxed, slightly dropped shoulder designed to layer comfortably over a heavyweight tee.",
      },
      {
        heading: "Between Sizes?",
        body: "Choose your true size for the intended architectural drape. Size down one step on Overshirts and Camp Linen styles if you prefer a closer torso fit.",
      },
    ],
  },
  shipping: {
    slug: "shipping",
    title: "Shipping & Delivery",
    word: "SHIPPING",
    summary:
      "Shipping windows and carrier fees below are visible placeholders ready for your real fulfillment provider.",
    sections: [
      {
        heading: "Dispatch Window (Placeholder)",
        body: "In-stock shirts dispatch within 1–2 business days from our studio. Complimentary express shipping activates automatically on orders above $150 (or ₹12,000), or with code FREESHIP.",
      },
      {
        heading: "Monogrammed Garments",
        body: "Cuff monogram embroidery adds 1 extra atelier day before dispatch. Monogrammed shirts are embroidered with tonal single-ply cotton thread.",
      },
      {
        heading: "Packaging",
        body: "Every shirt ships pressed in unbleached cotton archival dust bags inside plastic-free FSC-certified kraft mailers.",
      },
    ],
  },
  returns: {
    slug: "returns",
    title: "Returns & Exchanges",
    word: "RETURNS",
    summary:
      "Draft return and exchange terms — replace with your official store policy before accepting live payments.",
    sections: [
      {
        heading: "30-Day Window (Placeholder)",
        body: "Unworn shirts with original woven neck tags attached may be exchanged for another size or returned within 30 days of delivery. Custom monogrammed orders are final sale unless defective.",
      },
      {
        heading: "How to Start a Return",
        body: "Open Orders in your account menu, choose the order number, and reach out to atelier@selava-example.com with your desired exchange size.",
      },
    ],
  },
  care: {
    slug: "care",
    title: "Garment Care",
    word: "CARE",
    summary:
      "Designed to soften and patina across years of wear rather than sit untouched in dry cleaning plastic.",
    sections: [
      {
        heading: "Washing",
        body: "Cold gentle machine wash (30°C) inside-out with mild neutral detergent. Fasten collar and cuff buttons before washing to preserve fused interlining geometry.",
      },
      {
        heading: "Drying & Pressing",
        body: "Reshape while damp and hang on a wide contoured wooden hanger away from direct sun. Steam vertically for crisp poplin or wear Belgian linen slightly textured.",
      },
    ],
  },
  contact: {
    slug: "contact",
    title: "Contact Atelier",
    word: "CONTACT",
    summary:
      "Wholesale inquiries, private appointments, custom monogramming, or portfolio commissions.",
    sections: [
      {
        heading: "Direct Studio Line (Placeholder)",
        body: "Email: atelier@selava-example.com · Press & Collaborations: press@selava-example.com · Hours: Mon–Fri, 10:00–18:00 IST.",
      },
      {
        heading: "About This Demo",
        body: "SELAVA pairs real Next.js server API routes (/api/products, /api/checkout, /api/health) with client-persisted demo state so checkout, monogramming, promo codes, order history, and the Admin Studio all work out of the box.",
      },
    ],
  },
};
