"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ShoppingBag } from "lucide-react";
import Link from "next/link";
import Image from "@/src/components/ui/Image";
import { Button } from "@/src/components/ui/Button";
import { Reveal } from "@/src/components/motion/Reveal";
import { SectionHeader } from "@/src/components/ui/Section";
import { useAddToCart } from "@/src/hooks/useAddToCart";
import { useFeaturedProducts } from "@/src/hooks/useApi";
import { useIsPhone } from "@/src/hooks/useIsPhone";
import { useCartStore } from "@/src/store/useCartStore";
import { EASE_SOFT } from "@/src/lib/motion";
import { cn, formatPrice, swatchStyle, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import type { Product, ProductColor } from "@/src/types/product";

interface Bead {
  key: string;
  color: ProductColor & { image: string };
  product: Product;
}

/** Sort key that runs a strand through the rainbow, with greys and blacks at the end. */
function hueOrder(hex: string): number {
  const value = parseInt(hex.replace("#", ""), 16);
  if (Number.isNaN(value)) return 1000;
  const [r, g, b] = [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
  const max = Math.max(r, g, b);
  const spread = max - Math.min(r, g, b);
  if (spread < 0.08) return 500 + (1 - max) * 100;
  const hue = max === r ? ((g - b) / spread + 6) % 6 : max === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return hue * 60;
}

/** How far the middle of the strand hangs below its ends, in px. */
const SAG = 46;

/**
 * Every photographed colour in stock, strung like beads. Picking a bead shows
 * that exact piece, ready to add in that colour.
 */
export function ColourStrand({ fallbackData }: { fallbackData?: Product[] }) {
  const { data } = useFeaturedProducts(fallbackData);
  const products = data ?? fallbackData;
  const beads = useMemo<Bead[]>(
    () =>
      (products ?? [])
        .filter((product) => product.stock !== "out-of-stock")
        .flatMap((product) =>
          (product.variants?.colors ?? [])
            .filter((color): color is Bead["color"] => Boolean(color.image))
            .map((color) => ({ key: `${product.id}-${color.name}`, color, product })),
        )
        .sort((a, b) => hueOrder(a.color.hex) - hueOrder(b.color.hex)),
    [products],
  );
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const strandRef = useRef<HTMLDivElement>(null);
  const addToCart = useAddToCart();
  const isPhone = useIsPhone();
  const picked = beads.find((bead) => bead.key === pickedKey) ?? beads[0];
  const inCart = useCartStore((s) => s.items.some((i) => i.product.id === picked?.product.id && i.selectedColor === picked?.color.name));

  // A strand needs a few beads to be worth showing.
  if (beads.length < 5 || !picked) return null;
  const index = beads.indexOf(picked);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + beads.length) % beads.length;
    setPickedKey(beads[next].key);
    strandRef.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };

  return (
    <section
      className="overflow-hidden border-y border-line py-12 duration-700 sm:py-20 md:transition-colors"
      style={{ backgroundColor: `color-mix(in oklab, ${picked.color.hex} 16%, var(--surface))` }}
    >
      <div className="container">
        <SectionHeader title="Start with a colour" description="Every bead is a colour we have in stock right now. Pick one to see the piece." />

        <Reveal variant="drop">
          <div className="scrollbar-none -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div
              ref={strandRef}
              role="radiogroup"
              aria-label="Colours in stock"
              onKeyDown={onKeyDown}
              className="relative flex w-max min-w-full justify-between gap-2.5 px-2 pt-4"
              style={{ paddingBottom: SAG + 26 }}
            >
              <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-9 h-[46px] w-full overflow-visible">
                <path d="M0 0Q50 200 100 0" fill="none" stroke="var(--fg)" strokeOpacity="0.45" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
              </svg>
              {beads.map((bead, i) => {
                const t = i / (beads.length - 1);
                const active = bead === picked;
                return (
                  <button
                    key={bead.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    tabIndex={active ? 0 : -1}
                    aria-label={`${bead.color.name}, ${bead.product.name}`}
                    title={bead.color.name}
                    onClick={() => setPickedKey(bead.key)}
                    className="group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{ translate: `0 ${(4 * SAG * t * (1 - t)).toFixed(1)}px` }}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "block h-9 w-9 rounded-full shadow-[inset_-5px_-6px_9px_rgb(0_0_0/0.28),inset_4px_5px_7px_rgb(255_255_255/0.5),0_4px_9px_rgb(11_22_32/0.25)] transition-transform duration-500 ease-swing",
                        active ? "scale-[1.32]" : "group-hover:scale-[1.16]",
                      )}
                      style={swatchStyle(bead.color)}
                    />
                    {active && <motion.span layoutId="bead-ring" aria-hidden="true" transition={{ type: "spring", stiffness: 420, damping: 32 }} className="absolute -inset-2.5 rounded-full border-2 border-fg" />}
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        <div className="mt-4 grid items-center gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14">
          <div ref={photoRef} className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-brand-deep shadow-lg">
            <AnimatePresence initial={false}>
              <motion.div
                key={picked.key}
                className="absolute inset-0"
                initial={isPhone ? { opacity: 0, clipPath: "circle(130% at 50% 0%)" } : { opacity: 1, clipPath: "circle(0% at 50% 0%)" }}
                animate={{ opacity: 1, clipPath: "circle(130% at 50% 0%)" }}
                exit={{ opacity: 1, transition: { duration: 0.7 } }}
                transition={{ duration: isPhone ? 0.35 : 0.75, ease: EASE_SOFT }}
              >
                <Image src={picked.color.image} alt={`${picked.product.name} in ${picked.color.name}`} fill sizes="(max-width: 768px) 100vw, 50vw" placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} className="object-cover" />
              </motion.div>
            </AnimatePresence>
          </div>

          <div aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={picked.key}
                initial={{ opacity: 0, transform: "translateX(22px)" }}
                animate={{ opacity: 1, transform: "translateX(0px)" }}
                exit={{ opacity: 0, transform: "translateX(-14px)", transition: { duration: 0.12 } }}
                transition={{ duration: 0.4, ease: EASE_SOFT }}
              >
                <p className="font-serif text-4xl font-semibold tracking-tight text-fg sm:text-5xl">{picked.color.name}</p>
                <p className="mt-3 max-w-[34ch] text-base leading-relaxed text-fg">{picked.product.name}</p>
                <p className="tabular mt-3 text-2xl font-bold text-price">{formatPrice(picked.product.price)}</p>
              </motion.div>
            </AnimatePresence>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button size="lg" variant={inCart ? "secondary" : "primary"} className="sheen" onClick={() => addToCart(picked.product, { color: picked.color.name, from: photoRef.current })}>
                {inCart ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <ShoppingBag className="h-4 w-4" />}
                {inCart ? "Add one more" : `Add ${picked.color.name.toLowerCase()} to cart`}
              </Button>
              <Link href={`/product/${picked.product.slug}`} className="link-draw pb-1 text-[15px] font-semibold text-fg">
                See the product
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
