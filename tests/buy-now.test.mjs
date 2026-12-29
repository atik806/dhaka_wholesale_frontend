import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { loadComponentWithMocks } from "./load-typescript.mjs";

const require = createRequire(import.meta.url);
const product = {
  id: "product-1", slug: "test-product", name: "Test product", category: "Accessories",
  price: 100, images: [], rating: 0, reviewCount: 0, stock: "in-stock", stockQuantity: 10,
  description: "", tags: [], variants: { colors: [{ name: "Red", hex: "#ff0000" }, { name: "Blue", hex: "#0000ff" }] },
};

function find(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((item) => find(item, predicate));
  if (!node || typeof node !== "object") return [];
  return [...(predicate(node) ? [node] : []), ...find(node.props?.children, predicate)];
}

async function harness(cartColor, selectedColor = "Blue") {
  let hook = 0;
  const added = [], navigated = [];
  const dependencies = {
    "react/jsx-runtime": require("react/jsx-runtime"),
    react: { useState: (initial) => [hook++ === 2 ? selectedColor : initial, () => {}], useEffect() {}, useRef: () => ({ current: null }) },
    "next/navigation": { useParams: () => ({ slug: product.slug }), useRouter: () => ({ push: (path) => navigated.push(path) }) },
    "next/link": "a",
    "framer-motion": { motion: { div: "div", span: "span" }, AnimatePresence: "div" },
    "lucide-react": Object.fromEntries(["Heart", "ShoppingBag", "Minus", "Plus", "Share2", "ShieldCheck", "Truck", "RefreshCw"].map((name) => [name, "span"])),
    "@/src/components/product/ProductDescription": { ProductDescription: "div", hasProductDetails: () => false },
    "@/src/components/ui/Image": "img",
    "@/src/lib/utils": { cn: (...values) => values.filter(Boolean).join(" "), colorImageIndex: () => -1, formatPrice: String, slugify: String, swatchStyle: () => ({}) },
    "@/src/store/useCartStore": { useCartStore: () => ({ addItem: (item) => added.push(item), toggleWishlist() {}, isInWishlist: () => false, items: cartColor ? [{ product, quantity: 1, selectedColor: cartColor }] : [] }) },
    "@/src/providers/ToastProvider": { useToast: () => ({ addToast() {} }) },
    "@/src/hooks/useApi": { useProduct: () => ({ data: product }), useRelatedProducts: () => ({ data: [] }), useCategories: () => ({ data: [] }) },
    "@/src/components/layout/ChatButtons": { AskOnWhatsApp: "a" },
    "@/src/components/motion/DrawnCheck": { DrawnCheck: "span" },
    "@/src/components/motion/Reveal": { Reveal: "div" },
    "@/src/components/motion/RollingNumber": { RollingNumber: "span" },
    "@/src/hooks/useAddToCart": { useAddToCart: () => (item) => added.push(item) },
    "@/src/lib/constants": { DELIVERY_TIMES: {} },
    "@/src/lib/motion": { burstGlints() {}, nudge() {} },
    "@/src/lib/analytics": { trackViewContent() {} },
    "@/src/lib/opening-photo": { withOpeningPhoto: (item) => item },
  };
  for (const [path, name] of [
    ["product/ProductGallery", "ProductGallery"], ["product/ProductGrid", "ProductGrid"], ["product/ReviewSection", "ReviewSection"],
    ["ui/Breadcrumbs", "Breadcrumbs"], ["ui/Badge", "Badge"], ["ui/Button", "Button"],
    ["ui/EmptyState", "EmptyState"], ["ui/Skeleton", "ProductDetailSkeleton"], ["ui/Rating", "Rating"],
  ]) dependencies[`@/src/components/${path}`] = { [name]: name === "Button" ? "button" : "div" };
  const { ProductPageClient } = await loadComponentWithMocks(new URL("../app/product/[slug]/ProductPageClient.tsx", import.meta.url), dependencies);
  const tree = ProductPageClient({ initialProduct: product });
  const buy = find(tree, (node) => node.type === "button" && (JSON.stringify(node.props.children) ?? "").includes("Buy now"))[0];
  return { added, navigated, buy };
}

test("Buy now adds the selected colour when another colour is already in the cart", async () => {
  const page = await harness("Red");
  page.buy.props.onClick();
  assert.equal(page.added.length, 1);
  assert.equal(page.added[0].selectedColor, "Blue");
  assert.equal(page.navigated[0], "/checkout");
});

test("Buy now reuses the same selected variant without adding a duplicate", async () => {
  const page = await harness("Blue");
  page.buy.props.onClick();
  assert.equal(page.added.length, 0);
  assert.equal(page.navigated[0], "/checkout");
});

test("Buy now waits for a required colour selection", async () => {
  const page = await harness("Red", null);
  assert.equal(page.buy.props.disabled, true);
  page.buy.props.onClick();
  assert.equal(page.added.length, 0);
  assert.equal(page.navigated.length, 0);
});
