import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { loadComponentWithMocks, loadTypeScriptModule } from "./load-typescript.mjs";

const require = createRequire(import.meta.url);
const sale = { title: "20% off all products", enabled: true, starts_at: "2026-12-29T13:50:00.000Z", ends_at: "2026-12-31T17:59:00.000Z", products: [] };

const { useLiveSale: liveSale, OfferHeadline } = await loadComponentWithMocks(new URL("../src/components/home/HeroOffer.tsx", import.meta.url), {
  "react/jsx-runtime": require("react/jsx-runtime"),
  react: { useState: (value) => [value, () => {}], useEffect: () => {}, useRef: (current) => ({ current }) },
  swr: { __esModule: true, default: (_key, _fetcher, options) => ({ data: options.fallbackData }) },
  "@/src/components/motion/Glint": { Glint: "span" },
  "@/src/components/motion/Reveal": { Words: "span" },
  "@/src/components/motion/RollingNumber": { RollingNumber: "span" },
  "@/src/lib/api": { fetchFlashSale: async () => null },
  "@/src/lib/constants": { OFFER_POLL_MS: 60_000 },
  "@/src/lib/motion": { prefersReducedMotion: () => true },
  "@/src/lib/offers": await loadTypeScriptModule(new URL("../src/lib/offers.ts", import.meta.url)),
  "@/src/lib/promo-banner": await loadTypeScriptModule(new URL("../src/lib/promo-banner.ts", import.meta.url)),
  "@/src/lib/swing": { swing: () => {} },
});

const nodes = (node) => (Array.isArray(node) ? node.flatMap(nodes) : !node || typeof node !== "object" ? [] : [node, ...nodes(node.props?.children)]);
const characters = (title) => nodes(OfferHeadline({ title })).map((node) => node.props["data-char"]).filter(Boolean).join("");

test("the sale is shown from its first second and gone at its last", () => {
  const at = (time, value = sale) => liveSale(value, Date.parse(time));
  assert.equal(at("2026-12-29T13:49:59Z"), null);
  assert.equal(at("2026-12-29T13:50:00Z")?.title, sale.title);
  assert.equal(at("2026-12-31T17:58:59Z")?.title, sale.title);
  assert.equal(at("2026-12-31T17:59:00Z"), null);
  assert.equal(at("2026-12-30T00:00:00Z", { ...sale, enabled: false }), null);
  assert.equal(at("2026-12-30T00:00:00Z", null), null);
});

test("a percentage at the start of the sale name becomes the gold sign", () => {
  assert.equal(characters("20% off all products"), "20%");
  assert.equal(characters("২০% ছাড় সব পণ্যে"), "২০%");
});

test("a sale name without a percentage is shown as it is", () => {
  assert.equal(characters("Winter sale"), "");
  assert.match(JSON.stringify(OfferHeadline({ title: "Winter sale" })), /Winter sale/);
});
