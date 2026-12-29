"use client";

import { useRef, useState, memo, useEffect } from "react";
import { PhotoTransition } from "@/src/components/motion/PhotoTransition";
import { useIsPhone } from "@/src/hooks/useIsPhone";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, ShoppingBag, X } from "lucide-react";
import Image from "@/src/components/ui/Image";
import Link from "next/link";
import type { Product } from "@/src/types/product";
import { Badge } from "@/src/components/ui/Badge";
import { Button } from "@/src/components/ui/Button";
import { Rating } from "@/src/components/ui/Rating";
import { cn, colorImageIndex, formatPrice, safeImage, swatchStyle, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import { useAddToCart } from "@/src/hooks/useAddToCart";
import { Reveal } from "@/src/components/motion/Reveal";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";
import { burstGlints, EASE_SOFT, trackGlint } from "@/src/lib/motion";
import { rememberTappedProduct } from "@/src/lib/product-preview";
import { useCartStore } from "@/src/store/useCartStore";
import { useToast } from "@/src/providers/ToastProvider";

/** Photo thumbnails shown on the card cover. */
const THUMBS = 4;
/** Cards in the first rows load their photo right away instead of lazily. */
const EAGER_CARDS = 4;

interface ProductCardProps {
  product: Product;
  index?: number;
}

export const ProductCard = memo(function ProductCard({ product, index = 0 }: ProductCardProps) {
  const addToCartWithFeedback = useAddToCart();
  const toggleWishlist = useCartStore((s) => s.toggleWishlist);
  const { addToast } = useToast();
  const wishlisted = useCartStore((s) => s.wishlistIds.includes(product.id));
  const inCart = useCartStore((s) => s.items.some((i) => i.product.id === product.id));
  const photoRef = useRef<HTMLDivElement>(null);
  const images = (product.images ?? []).filter(Boolean);
  const [activeImage, setActiveImage] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  // Thumbnails wait for the main photo, so a grid's main photos don't queue
  // behind three or four thumbnails each.
  const [mainLoaded, setMainLoaded] = useState(false);
  const eager = index < EAGER_CARDS;
  const imgSrc = failed[activeImage]
    ? "/placeholder.svg"
    : images[activeImage] || safeImage(product.images);
  const [justAdded, setJustAdded] = useState(false);
  // Products sold in several colours ask for one before adding to the cart.
  const [pickingColor, setPickingColor] = useState(false);

  useEffect(() => {
    if (!justAdded) return;
    const t = window.setTimeout(() => setJustAdded(false), 2200);
    return () => window.clearTimeout(t);
  }, [justAdded]);

  const colors = product.variants?.colors ?? [];
  const showAdded = justAdded || inCart;
  const isOutOfStock = product.stock === "out-of-stock";
  const isPhone = useIsPhone();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock === "out-of-stock") return;
    if (colors.length > 1) {
      setPickingColor((open) => !open);
      return;
    }
    addToCart(colors[0]?.name);
  };

  const previewColor = (color: string) => {
    const index = colorImageIndex(product, color);
    if (index >= 0) setActiveImage(index);
  };

  const addToCart = (color?: string) => {
    addToCartWithFeedback(product, { color, from: photoRef.current });
    setPickingColor(false);
    setJustAdded(true);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
    if (!wishlisted) {
      const r = e.currentTarget.getBoundingClientRect();
      burstGlints(r.left + r.width / 2, r.top + r.height / 2, { color: "var(--sale)" });
    }
    addToast(
      wishlisted ? "Removed from wishlist" : `${product.name} added to wishlist`,
      "success"
    );
  };

  const discountPercent = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : null;

  return (
    // Sorting or filtering glides the cards that stay to their new places. A phone would
    // have to measure every card on every page change for it, so there they just move.
    <motion.div layout={isPhone ? false : "position"} transition={{ duration: 0.5, ease: EASE_SOFT }} className="h-full">
    <Reveal delay={(index % 4) * 70} className="h-full">
      <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_var(--line)] transition duration-500 ease-soft hover:-translate-y-1 hover:shadow-[0_0_0_1px_var(--line-strong),0_22px_40px_-14px_hsl(var(--shadow-color)/0.3)]">
        {/* The photo travels to the product page when the card is opened. */}
        <PhotoTransition name={`photo-${product.id}`}>
        <div ref={photoRef} onPointerMove={trackGlint} className="relative aspect-[4/5] overflow-hidden bg-surface-2">
          <Link
            href={`/product/${product.slug}`}
            onClick={() => rememberTappedProduct(product)}
            className="relative block h-full w-full"
            tabIndex={-1}
            aria-hidden="true"
          >
            <Image
              src={imgSrc}
              alt={product.name}
              fill
              placeholder="blur"
              blurDataURL={IMAGE_BLUR_PLACEHOLDER}
              className={cn(
                "object-cover transition-transform duration-700 ease-soft group-hover:scale-[1.06]",
                isOutOfStock && "opacity-60",
              )}
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 33vw, 320px"
              loading={eager ? "eager" : "lazy"}
              fetchPriority={eager ? "high" : "auto"}
              onLoad={() => setMainLoaded(true)}
              onError={() => {
                setFailed((f) => ({ ...f, [activeImage]: true }));
                setMainLoaded(true);
              }}
            />
          </Link>

          {/* Up to 4 photos on the cover: tap (or hover) a thumbnail to swap the main
              photo. When there are more, the last tile shows "+N" and opens the product. */}
          {images.length > 1 && mainLoaded && (
            <div className="absolute bottom-2 left-2 z-10 flex gap-1">
              {images.slice(0, THUMBS).map((img, i) => {
                const extra = images.length - THUMBS;
                const isMore = i === THUMBS - 1 && extra > 0;
                const tileClass = cn(
                  "relative h-8 w-8 overflow-hidden rounded-md border-2 bg-surface-2 shadow-sm transition-all sm:h-9 sm:w-9",
                  i === activeImage && !isMore
                    ? "border-accent"
                    : "border-surface/90 hover:border-accent/70",
                );
                const thumb = (
                  <Image
                    src={img}
                    alt=""
                    fill
                    sizes="36px"
                    loading="lazy"
                    className="object-cover"
                  />
                );
                return isMore ? (
                  <Link
                    key={i}
                    href={`/product/${product.slug}`}
            onClick={() => rememberTappedProduct(product)}
                    aria-label={`+${extra + 1} more photos; see all ${images.length} photos of ${product.name}`}
                    className={tileClass}
                  >
                    {thumb}
                    <span className="tabular absolute inset-0 flex items-center justify-center bg-black/55 text-[11px] font-bold text-white">
                      +{extra + 1}
                    </span>
                  </Link>
                ) : (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveImage(i);
                    }}
                    onMouseEnter={() => setActiveImage(i)}
                    aria-label={`Show photo ${i + 1} of ${images.length}`}
                    aria-pressed={i === activeImage}
                    className={tileClass}
                  >
                    {thumb}
                  </button>
                );
              })}
            </div>
          )}

          {/* Soft light that follows the pointer */}
          <span aria-hidden="true" className="glint z-[1]" />

          {/* Badges */}
          <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex flex-col items-start gap-1.5">
            {discountPercent ? (
              <Badge variant="sale">-{discountPercent}%</Badge>
            ) : product.isNew ? (
              <Badge variant="new">New</Badge>
            ) : null}
            {isOutOfStock && <Badge variant="out-of-stock">Out of stock</Badge>}
          </div>

          {/* Colour picker for multi-colour products, over the bottom of the photo */}
          <AnimatePresence>
            {pickingColor && (
              <motion.div
                initial={{ opacity: 0, transform: "translateY(12px)" }}
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={{ opacity: 0, transform: "translateY(12px)" }}
                transition={{ duration: 0.18 }}
                role="group"
                aria-label={`Choose a colour for ${product.name}`}
                onKeyDown={(e) => e.key === "Escape" && setPickingColor(false)}
                className="absolute inset-x-2 bottom-2 z-20 max-h-[calc(100%-1rem)] overflow-y-auto rounded-lg border border-line bg-surface/95 p-1.5 shadow-lg min-[360px]:p-2 sm:p-2.5"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <p className="whitespace-nowrap text-[12px] font-semibold text-fg">Pick a colour</p>
                  <button
                    type="button"
                    onClick={() => setPickingColor(false)}
                    aria-label="Close colour picker"
                    className="-m-1 flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1 min-[360px]:gap-1.5">
                  {colors.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => addToCart(color.name)}
                      // Pointer and keyboard users see the colour's photo before choosing.
                      onMouseEnter={() => previewColor(color.name)}
                      onFocus={() => previewColor(color.name)}
                      aria-label={`Add ${color.name} to cart`}
                      title={color.name}
                      className={cn(
                        "relative overflow-hidden border-2 border-surface bg-surface-2 shadow-[0_0_0_1px_var(--line-strong)] transition-transform hover:scale-105 hover:shadow-[0_0_0_2px_var(--accent)] focus-visible:shadow-[0_0_0_2px_var(--accent)] active:scale-95",
                        color.image ? "h-8 w-8 rounded-md min-[360px]:h-9 min-[360px]:w-9" : "h-8 w-8 rounded-full",
                      )}
                      style={color.image ? undefined : swatchStyle(color)}
                    >
                      {color.image && (
                        <>
                          <Image src={color.image} alt="" fill sizes="36px" className="object-cover" />
                          <span
                            aria-hidden="true"
                            className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full border border-surface"
                            style={swatchStyle(color)}
                          />
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Wishlist button */}
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            aria-pressed={wishlisted}
            className="absolute right-2.5 top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-fg shadow-md transition duration-200 ease-soft hover:scale-110 active:scale-90"
          >
            <Heart
              key={String(wishlisted)}
              className={cn("h-[18px] w-[18px]", wishlisted && "heart-beat fill-sale text-sale")}
            />
          </button>
        </div>
        </PhotoTransition>

        {/* Content */}
        <div className="flex flex-1 flex-col p-3 sm:p-3.5">
          {/* Product name */}
          <h3 className="font-sans text-sm font-medium leading-snug tracking-normal sm:text-[15px]">
            <Link
              href={`/product/${product.slug}`}
            onClick={() => rememberTappedProduct(product)}
              className="line-clamp-2 text-fg transition-colors hover:text-link"
            >
              {product.name}
            </Link>
          </h3>

          {/* Price section */}
          <div className="mt-auto pt-2.5">
            {/* The rating keeps its place beside the price; on narrow cards the old price wraps below. */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="tabular text-[16px] font-bold text-price sm:text-[17px] tracking-tight">
                  {formatPrice(product.price)}
                </span>
                {product.originalPrice && (
                  <span className="tabular text-xs text-muted line-through decoration-2">
                    {formatPrice(product.originalPrice)}
                  </span>
                )}
              </div>
              <Rating value={product.rating} count={product.reviewCount} className="mt-[3px] shrink-0" />
            </div>
          </div>

          {/* Add to cart button */}
          <div className="mt-3">
            <Button
              variant={isOutOfStock || pickingColor ? "outline" : showAdded ? "secondary" : "primary"}
              size="sm"
              fullWidth
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              aria-live="polite"
              className={cn("h-10!", !isOutOfStock && !pickingColor && !showAdded && "sheen")}
            >
              {isOutOfStock ? (
                "Sold out"
              ) : pickingColor ? (
                <span>Cancel</span>
              ) : showAdded ? (
                <>
                  <DrawnCheck />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  <span>Add to cart</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </Reveal>
    </motion.div>
  );
});
