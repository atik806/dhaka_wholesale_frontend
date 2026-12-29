export const SITE_NAME = "Dhaka Wholesale";

/**
 * The shop's motto, shown in the footer: "Honesty is the capital of business."
 * Its letters have their own small font (app/fonts/motto.woff2): cut it again when the words change.
 */
export const SITE_MOTTO = "সততাই ব্যবসার মূলধন।";

/** Official shop contact, shown in the footer, contact page and receipts. */
export const SHOP_EMAIL = "contact@dhakawholesale.com";
export const SHOP_PHONE = "01761931958";
export const SHOP_ADDRESS = "Bashundhara R/A, Dhaka";
/** When the phone is answered. Messenger is open all day. */
export const SUPPORT_HOURS = "Every day, 10am – 8pm";
export const SITE_DESCRIPTION = "Bangladesh's trusted online store. Quality products, cash on delivery, and fast shipping nationwide.";
export const SITE_URL = "https://dhakawholesale.com";

/** Facebook Messenger chat with the shop's page; support answers here 24/7. */
export const MESSENGER_URL = "https://m.me/61588527085764";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;

if (!apiUrl) {
  console.warn("NEXT_PUBLIC_API_URL is not set — API calls will fail");
}

/**
 * Absolute backend URL — used for server-side fetches (RSC / ISR / route
 * handlers), which have no origin of their own.
 */
export const API_ORIGIN_BASE = apiUrl || "http://localhost:5000/api";

/**
 * In the browser we deliberately call the app's OWN origin (`/api`), which
 * `next.config.ts` rewrites to `API_ORIGIN_BASE`. This keeps the `dw_session`
 * auth cookie first-party: a cross-site cookie (frontend on dhakawholesale.com,
 * backend on *.vercel.app) is dropped by Safari and by Chrome's third-party
 * cookie controls, which is what breaks admin/customer login. On the server
 * there is no origin, so we hit the backend directly.
 */
export const API_BASE =
  typeof window === "undefined" ? API_ORIGIN_BASE : "/api";

export const sortOptions = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
  { value: "popular", label: "Most Popular" },
];

export const DELIVERY_CHARGES = {
  inside_dhaka: 80,
  outside_dhaka: 120,
} as const;

/** Usual delivery time after dispatch, quoted wherever the shop promises one. */
export const DELIVERY_TIMES = {
  inside_dhaka: "24–48 hours",
  outside_dhaka: "48–72 hours",
} as const;

export type DeliveryZone = keyof typeof DELIVERY_CHARGES;

export const DELIVERY_ZONE_LABELS: Record<DeliveryZone, string> = {
  inside_dhaka: "Inside Dhaka",
  outside_dhaka: "Outside Dhaka",
};

export const priceRanges = [
  { value: "all", label: "All Prices" },
  { value: "0-100", label: "Under ৳100" },
  { value: "100-200", label: "৳100 to ৳200" },
  { value: "200-500", label: "৳200 to ৳500" },
  { value: "500-999999", label: "Over ৳500" },
];

// Storefront polling only catches admin edits to offers/banners — sale start
// and end are handled by client timers. Each poll costs a backend function
// invocation (or a CDN hit), so keep these slow.
export const OFFER_POLL_MS = 60_000;
export const QUOTE_REFRESH_MS = 60_000;
