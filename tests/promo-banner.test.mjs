import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import {
  loadComponentWithMocks,
  loadTypeScriptModule,
} from "./load-typescript.mjs";

const require = createRequire(import.meta.url);
const settings = {
  badge: "Warehouse special",
  title: "Our custom promotion",
  subtitle: "Custom description",
  button_text: "Browse products",
  button_link: "/shop",
  enabled: true,
};

async function loadBanner(promo, now = "2026-10-21T10:00:00Z", saleEnabled = true, saleKnown = true) {
  return loadComponentWithMocks(
    new URL("../src/components/home/PromoBanner.tsx", import.meta.url),
    {
      "react/jsx-runtime": require("react/jsx-runtime"),
      react: {
        useState: () => [Date.parse(now), () => {}],
        useEffect: () => {},
      },
      swr: {
        __esModule: true,
        default: () => ({
          data: saleKnown ? {
            title: "Flash sale overrides",
            enabled: saleEnabled,
            starts_at: "2026-10-21T00:00:00Z",
            ends_at: "2026-10-22T00:00:00Z",
          } : undefined,
        }),
      },
      "lucide-react": { ArrowRight: "span" },
      "@/src/components/motion/RollingNumber": { RollingNumber: "span" },
      "@/src/components/motion/Reveal": { Reveal: "div" },
      "next/link": "a",
      "@/src/hooks/useApi": { usePromoBanner: () => ({ data: promo }) },
      "@/src/lib/constants": { OFFER_POLL_MS: 60000 },
      "@/src/lib/api": { fetchFlashSale: async () => null },
      "@/src/lib/offers": await loadTypeScriptModule(
        new URL("../src/lib/offers.ts", import.meta.url),
      ),
      "@/src/lib/utils": { safePromoLink: (value) => value },
      "@/src/lib/promo-banner": await loadTypeScriptModule(
        new URL("../src/lib/promo-banner.ts", import.meta.url),
      ),
    },
  );
}

test("a configured flash sale cannot replace saved promo banner content", async () => {
  const { PromoBanner } = await loadBanner({ success: true, data: settings });
  const tree = JSON.stringify(PromoBanner({}));
  assert.match(tree, /Our custom promotion/);
  assert.doesNotMatch(tree, /Flash sale overrides/);
});

test("turning off the promo banner hides it even when a flash sale exists", async () => {
  const { PromoBanner } = await loadBanner({
    data: { ...settings, enabled: false },
  });
  assert.equal(PromoBanner({}), null);
});

test("a banner that announces a finished sale hides itself", async () => {
  const live = { ...settings, button_link: "/offers" };
  const { PromoBanner } = await loadBanner({ data: live });
  assert.match(JSON.stringify(PromoBanner({})), /Our custom promotion/);
  const over = await loadBanner({ data: live }, "2026-10-23T10:00:00Z");
  assert.equal(over.PromoBanner({}), null);
  const endedEarly = await loadBanner({ data: live }, "2026-10-21T10:00:00Z", false);
  assert.equal(endedEarly.PromoBanner({}), null);
});

test("an offer card shows only between the first and the last second of its sale", async () => {
  const promo = { data: { ...settings, button_link: "/offers" } };
  const shown = async (...args) => (await loadBanner(promo, ...args)).PromoBanner({}) !== null;
  assert.equal(await shown("2026-10-20T23:59:59Z"), false, "before the start");
  assert.equal(await shown("2026-10-21T00:00:00Z"), true, "at the start");
  assert.equal(await shown("2026-10-21T23:59:59Z"), true, "in the last second");
  assert.equal(await shown("2026-10-22T00:00:00Z"), false, "at the end");
  assert.equal(await shown("2026-10-21T10:00:00Z", true, false), false, "while the sale is still loading");
});

test("every way of linking to the Offers page counts as announcing the sale", async () => {
  const { announcesSale } = await loadTypeScriptModule(new URL("../src/lib/promo-banner.ts", import.meta.url));
  for (const link of ["/offers", " /offers/ ", "/offers?ref=home", "https://dhakawholesale.com/offers", "https://www.dhakawholesale.com/offers/"]) assert.equal(announcesSale(link), true, link);
  for (const link of ["/shop", "/offers-guide", "/shop/offers", "https://example.com/offers"]) assert.equal(announcesSale(link), false, link);
});

test("nothing saved means no banner, not an invented sale", async () => {
  const { PromoBanner } = await loadBanner(null);
  assert.equal(PromoBanner({}), null);
});

test("a live sale's banner badge shows the sale's real end date", async () => {
  const { saleEndBadge } = await loadTypeScriptModule(new URL("../src/lib/promo-banner.ts", import.meta.url));
  // 23:59 in Dhaka on 16 December, even though it is still the 16th in UTC.
  const end = "2026-12-16T17:59:00.000Z";
  assert.equal(saleEndBadge(end, { badge: "১ ডিসেম্বর পর্যন্ত", title: "২০% ছাড়" }), "১৬ ডিসেম্বর পর্যন্ত");
  assert.equal(saleEndBadge("2026-12-31T18:30:00Z", { badge: "", title: "২০% ছাড়" }), "১ জানুয়ারি পর্যন্ত");
  assert.equal(saleEndBadge(end, { badge: "Limited time", title: "Winter sale" }), "Until 16 December");
  assert.equal(saleEndBadge("soon", { badge: "x", title: "y" }), null);
});
