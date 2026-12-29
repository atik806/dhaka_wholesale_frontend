import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { loadComponentWithMocks } from "./load-typescript.mjs";

const require = createRequire(import.meta.url);
const { getImageProps } = require("next/image");

const photo = (n) => ({ id: `p${n}`, slug: `p-${n}`, name: `Product ${n}`, price: n * 50, images: [`https://example.com/${n}.jpg`] });

async function loadHero() {
  const Image = () => null;
  const { HeroSection } = await loadComponentWithMocks(new URL("../src/components/home/HeroSection.tsx", import.meta.url), {
    "react/jsx-runtime": require("react/jsx-runtime"),
    react: { useEffect: () => {}, useCallback: (callback) => callback, useRef: (current) => ({ current }) },
    "lucide-react": Object.fromEntries(["ArrowRight", "ChevronLeft", "ChevronRight", "RefreshCw", "ShieldCheck", "Truck", "Wallet"].map((name) => [name, "span"])),
    "@/src/components/ui/Image": Image,
    "next/link": "a",
    "@/src/components/ui/Button": { buttonClasses: () => "button" },
    "@/src/components/motion/Reveal": { Words: "span" },
    "@/src/components/motion/Glint": { Glint: "span" },
    "@/src/hooks/useApi": { useFeaturedProducts: (fallback) => ({ data: fallback }) },
    "@/src/lib/motion": { prefersReducedMotion: () => true },
    "@/src/lib/utils": { formatPrice: String, safeImage: (images) => images[0], IMAGE_BLUR_PLACEHOLDER: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///w==" },
  });
  const imageProps = (node) => {
    if (Array.isArray(node)) return node.flatMap(imageProps);
    if (!node || typeof node !== "object") return [];
    if (node.type === Image) return [node.props];
    return imageProps(node.props?.children);
  };
  return (props) => imageProps(HeroSection(props));
}

test("every hero photo uses image props accepted by the installed Next.js", async () => {
  const images = (await loadHero())({ fallbackData: [1, 2, 3, 4, 5, 6].map(photo) });
  assert.equal(images.length, 6);
  // Product photos are served unoptimized, straight from storage.
  for (const props of images) assert.doesNotThrow(() => getImageProps({ ...props, unoptimized: true }), `Invalid Next image props for ${props.src}`);
  assert.notEqual(getImageProps({ ...images[0], unoptimized: true }).props.loading, "lazy", "the first hero photo must never be lazy");
});

test("the hero still shows a photo when the catalogue cannot be reached", async () => {
  const images = (await loadHero())();
  assert.equal(images.length, 1);
  assert.doesNotThrow(() => getImageProps(images[0]));
});
