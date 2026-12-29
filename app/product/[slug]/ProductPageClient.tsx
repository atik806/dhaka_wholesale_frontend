"use client";

import { AskOnWhatsApp } from "@/src/components/layout/ChatButtons";
import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useParams, useRouter } from "next/navigation";
import {
  Heart,
  ShoppingBag,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  Truck,
  RefreshCw,
} from "lucide-react";
import { ProductDescription, hasProductDetails } from "@/src/components/product/ProductDescription";
import Image from "@/src/components/ui/Image";
import { ProductGallery } from "@/src/components/product/ProductGallery";
import { ProductGrid } from "@/src/components/product/ProductGrid";
import { ReviewSection } from "@/src/components/product/ReviewSection";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { Badge } from "@/src/components/ui/Badge";
import { Button } from "@/src/components/ui/Button";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ProductDetailSkeleton } from "@/src/components/ui/Skeleton";
import { Rating } from "@/src/components/ui/Rating";
import { cn, colorImageIndex, formatPrice, slugify, swatchStyle } from "@/src/lib/utils";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";
import { Reveal } from "@/src/components/motion/Reveal";
import { RollingNumber } from "@/src/components/motion/RollingNumber";
import { useAddToCart } from "@/src/hooks/useAddToCart";
import { DELIVERY_TIMES } from "@/src/lib/constants";
import { burstGlints, nudge } from "@/src/lib/motion";
import { useCartStore } from "@/src/store/useCartStore";
import { useToast } from "@/src/providers/ToastProvider";
import { useProduct, useRelatedProducts, useCategories } from "@/src/hooks/useApi";
import type { Product } from "@/src/types/product";
import { trackViewContent } from "@/src/lib/analytics";
import { withOpeningPhoto } from "@/src/lib/opening-photo";

/** Real units left when the API sends them, so "low stock" is a fact and not a push. */
function stockLabel(product: Product): string {
  if (product.stock === "out-of-stock") return "Out of stock";
  if (product.stock === "in-stock") return "In stock";
  return product.stockQuantity ? `Only ${product.stockQuantity} left` : "Low stock";
}

const optionLabel = "mb-2.5 text-sm font-semibold text-fg";
const stepper = "flex h-12 w-12 items-center justify-center text-fg transition duration-200 hover:bg-surface-2 active:scale-90 disabled:opacity-40";

export function ProductPageClient({ initialProduct }: { initialProduct?: Product | null }) {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const { addItem, toggleWishlist, isInWishlist, items } = useCartStore();
  const { addToast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>();
  const [selectedColor, setSelectedColor] = useState<string>();
  const [imageIndex, setImageIndex] = useState(0);
  // Picking a colour shows its photo in the gallery when one is linked.
  const pickColor = (name: string) => {
    setSelectedColor(name);
    const index = product ? colorImageIndex(product, name) : -1;
    if (index >= 0) setImageIndex(index);
  };
  const [justAdded, setJustAdded] = useState(false);
  // The phone buy bar only shows once the main Add to cart row scrolls away.
  const actionsRef = useRef<HTMLDivElement>(null);
  const [actionsVisible, setActionsVisible] = useState(true);
  const optionsRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const addToCart = useAddToCart();

  useEffect(() => {
    if (!justAdded) return;
    const t = window.setTimeout(() => setJustAdded(false), 2200);
    return () => window.clearTimeout(t);
  }, [justAdded]);

  const { data, isLoading, error, mutate } = useProduct(slug, initialProduct);
  const product = withOpeningPhoto(data);

  const hasProduct = Boolean(product);
  const viewedId = product?.id;
  useEffect(() => {
    if (!product) return;
    trackViewContent({ id: product.id, name: product.name, price: product.price, quantity: 1 });
    // Once per product page, not on every revalidation of the same product.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewedId]);
  useEffect(() => {
    const el = actionsRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setActionsVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [hasProduct]);
  const { data: related } = useRelatedProducts(slug);
  const { data: liveCategories = [] } = useCategories();

  if (isLoading && !product) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="container py-10">
        {error ? (
          <EmptyState page title="This product could not be loaded" description="Please check your connection and try again." actionLabel="Try again" onAction={() => mutate()} />
        ) : (
          <EmptyState page title="Product not found" description="It may no longer be available, or the link is out of date." actionLabel="Back to the shop" actionHref="/shop" />
        )}
      </div>
    );
  }

  const wishlisted = isInWishlist(product.id);
  const isOutOfStock = product.stock === "out-of-stock";
  const inCart = items.some((i) =>
    i.product.id === product.id &&
    (i.selectedSize ?? null) === (selectedSize ?? null) &&
    (i.selectedColor ?? null) === (selectedColor ?? null),
  );
  const showAdded = justAdded || inCart;

  // Cap the quantity stepper at real stock when the API exposes it (falls back
  // to a sane ceiling for list-card data that omits stock_quantity).
  const maxQty = Math.max(
    1,
    Math.min(product.stockQuantity ?? 100, 100),
  );
  const effectiveQuantity = Math.min(quantity, maxQty);

  // A product with variants must have one picked before it can be added — the
  // cart keys on size/colour and the server records them per line.
  const needsSize = Boolean(product.variants?.sizes?.length) && !selectedSize;
  const needsColor = Boolean(product.variants?.colors?.length) && !selectedColor;
  const missingVariant = needsSize || needsColor;

  const handleAdd = () => {
    if (isOutOfStock) return;
    // Not ready yet: point at the choice that is missing.
    if (missingVariant) return nudge(optionsRef.current);
    addToCart(product, { quantity: effectiveQuantity, size: selectedSize, color: selectedColor, from: photoRef.current });
    setJustAdded(true);
  };

  // Facebook shoppers expect a one-tap order: add (unless it is already in the
  // cart) and go straight to checkout.
  const handleBuyNow = () => {
    if (isOutOfStock || missingVariant) return;
    if (!inCart) {
      addItem({ product, quantity: effectiveQuantity, selectedSize, selectedColor });
    }
    router.push("/checkout");
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: product.name, url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      addToast("Product link copied to clipboard", "success");
    }
  };

  const handleWishlist = (event: React.MouseEvent<HTMLButtonElement>) => {
    toggleWishlist(product.id);
    if (wishlisted) return;
    const r = event.currentTarget.getBoundingClientRect();
    burstGlints(r.left + r.width / 2, r.top + r.height / 2, { color: "var(--sale)" });
  };

  const missingLabel = needsSize ? "Choose a size" : "Choose a colour";
  const colors = product.variants?.colors ?? [];
  const sizes = product.variants?.sizes ?? [];
  const showDetails = hasProductDetails(product.description, product.name) || product.tags?.length > 0;

  return (
    <div className="min-h-screen bg-canvas">
      <div className="container py-5 sm:py-8">
        <Breadcrumbs
          items={[
            { label: "Shop", href: "/shop" },
            { label: product.category, href: `/shop/${product.categorySlug ?? liveCategories.find((c) => c.name === product.category)?.slug ?? slugify(product.category)}` },
            { label: product.name },
          ]}
        />

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <ProductGallery productId={product.id} images={product.images} name={product.name} index={imageIndex} onIndexChange={setImageIndex} photoRef={photoRef} />
          </div>

          {/* Buy box: stays beside the photo while it is taller than the text. */}
          <div className="min-w-0 lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <h1 className="enter text-[1.75rem] font-semibold leading-[1.15] text-fg sm:text-4xl">{product.name}</h1>

              <div className="enter mt-4 flex flex-wrap items-center gap-x-3 gap-y-2" style={{ "--d": "70ms" } as React.CSSProperties}>
                <span className="tabular text-3xl font-bold text-price">{formatPrice(product.price)}</span>
                {product.originalPrice && (
                  <>
                    <span className="tabular text-base text-muted line-through">{formatPrice(product.originalPrice)}</span>
                    <Badge variant="sale">Save {formatPrice(product.originalPrice - product.price)}</Badge>
                  </>
                )}
                {!product.originalPrice && product.isNew && <Badge variant="new">New</Badge>}
                <Rating value={product.rating} count={product.reviewCount} size="md" />
              </div>
              <p className={cn("enter mt-2.5 flex items-center gap-2 text-sm font-semibold", isOutOfStock ? "text-danger" : product.stock === "low-stock" ? "text-accent-text" : "text-success")} style={{ "--d": "110ms" } as React.CSSProperties}>
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-current" />
                {stockLabel(product)}
              </p>

              <div ref={optionsRef} className="enter mt-6 space-y-6" style={{ "--d": "160ms" } as React.CSSProperties}>
                {colors.length > 0 && (
                  <div role="group" aria-label="Colour">
                    <p className={optionLabel}>
                      Colour
                      <span className="ml-2 font-normal text-muted">{selectedColor ?? `${colors.length} to choose from`}</span>
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {colors.map((color) => {
                        const selected = selectedColor === color.name;
                        // A colour with a linked photo shows that photo, so shoppers
                        // see the exact item even when the gallery is scrolled away.
                        return (
                          <button
                            key={color.name}
                            type="button"
                            onClick={() => pickColor(color.name)}
                            aria-label={color.name}
                            aria-pressed={selected}
                            title={color.name}
                            className={cn("group relative", color.image ? "h-[4.25rem] w-[4.25rem] rounded-2xl" : "h-11 w-11 rounded-full")}
                          >
                            {color.image ? (
                              <span className={cn("absolute inset-0 overflow-hidden rounded-xl bg-surface-2 transition duration-300 ease-soft", selected ? "scale-[0.84]" : "group-hover:scale-[1.05]")}>
                                <Image src={color.image} alt="" fill sizes="68px" className="object-cover" />
                              </span>
                            ) : (
                              <span className={cn("absolute inset-0 rounded-full border border-line-strong transition duration-300 ease-soft", selected ? "scale-[0.72]" : "group-hover:scale-105")} style={swatchStyle(color)} />
                            )}
                            {color.image && <span aria-hidden="true" className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-2 border-canvas shadow-sm" style={swatchStyle(color)} />}
                            {selected && <motion.span layoutId="colour-ring" aria-hidden="true" transition={{ type: "spring", stiffness: 460, damping: 34 }} className={cn("absolute inset-0 border-[2.5px] border-accent", color.image ? "rounded-2xl" : "rounded-full")} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {sizes.length > 0 && (
                  <div role="group" aria-label="Size">
                    <p className={optionLabel}>
                      Size
                      {selectedSize && <span className="ml-2 font-normal text-muted">{selectedSize}</span>}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sizes.map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          aria-pressed={selectedSize === size}
                          className={cn("min-h-11 min-w-12 rounded-lg border px-4 text-sm font-semibold transition duration-200 active:scale-95", selectedSize === size ? "border-picked bg-picked text-picked-fg" : "border-line-strong bg-surface text-fg hover:border-fg")}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {!isOutOfStock && (
                <div className="enter mt-6 flex flex-wrap items-center gap-4" style={{ "--d": "210ms" } as React.CSSProperties}>
                  <div role="group" aria-label="Quantity" className="flex items-center overflow-hidden rounded-full border border-line-strong bg-surface">
                    <button type="button" onClick={() => setQuantity(Math.max(1, effectiveQuantity - 1))} disabled={effectiveQuantity <= 1} aria-label="Decrease quantity" className={stepper}>
                      <Minus className="h-4 w-4" />
                    </button>
                    <span aria-live="polite" className="flex w-8 justify-center text-base font-bold text-fg">
                      <RollingNumber value={String(effectiveQuantity)} />
                    </span>
                    <button type="button" onClick={() => setQuantity(Math.min(effectiveQuantity + 1, maxQty))} disabled={effectiveQuantity >= maxQty} aria-label="Increase quantity" className={stepper}>
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="flex items-baseline gap-1.5 text-sm text-muted">
                    Total <RollingNumber value={formatPrice(product.price * effectiveQuantity)} className="text-lg font-bold text-price" />
                  </span>
                </div>
              )}

              <div ref={actionsRef} className="enter mt-6 space-y-2.5" style={{ "--d": "260ms" } as React.CSSProperties}>
                <div className="flex items-center gap-2.5">
                  <Button type="button" size="lg" variant={isOutOfStock ? "outline" : showAdded ? "secondary" : "primary"} onClick={handleAdd} disabled={isOutOfStock} aria-live="polite" className="sheen h-14 min-w-0 flex-1">
                    {isOutOfStock ? "Sold out" : missingVariant ? missingLabel : showAdded ? <><DrawnCheck />Added to cart</> : <><ShoppingBag className="h-5 w-5" />Add to cart</>}
                  </Button>
                  <Button type="button" variant="outline" size="icon" onClick={handleWishlist} aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={wishlisted} className="h-14 w-14 shrink-0">
                    <Heart key={String(wishlisted)} className={cn("h-5 w-5", wishlisted && "heart-beat fill-sale text-sale")} />
                  </Button>
                  <Button type="button" variant="outline" size="icon" onClick={handleShare} aria-label="Share this product" className="h-14 w-14 shrink-0">
                    <Share2 className="h-5 w-5" />
                  </Button>
                </div>
                {!isOutOfStock && (
                  <Button type="button" size="lg" variant="secondary" onClick={handleBuyNow} disabled={missingVariant} className="h-14 w-full">
                    Buy now, pay cash on delivery
                  </Button>
                )}
              </div>

              <ul className="enter mt-7 divide-y divide-line border-y border-line text-sm" style={{ "--d": "310ms" } as React.CSSProperties}>
                {[
                  { icon: ShieldCheck, title: "Cash on delivery", detail: "anywhere in Bangladesh" },
                  { icon: Truck, title: DELIVERY_TIMES.inside_dhaka, detail: "delivery inside Dhaka" },
                  { icon: RefreshCw, title: "7-day exchange", detail: "for damaged or wrong items" },
                ].map(({ icon: Icon, title, detail }) => (
                  <li key={title} className="flex items-center gap-3 py-3">
                    <Icon className="h-5 w-5 shrink-0 text-accent-text" strokeWidth={1.8} aria-hidden="true" />
                    <span className="text-muted"><span className="font-semibold text-fg">{title}</span> {detail}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <AskOnWhatsApp about={`Hello, I have a question about ${product.name}: https://www.dhakawholesale.com/product/${product.slug}`}>Ask us about this</AskOnWhatsApp>
                <span className="font-mono text-xs text-muted">SKU {product.id.slice(0, 8).toUpperCase()}</span>
              </div>
            </div>
          </div>
        </div>

        {showDetails && (
          <Reveal as="section" className="mt-14 border-t border-line pt-10">
            <h2 className="mb-5 text-2xl font-semibold text-fg sm:text-3xl">Product details</h2>
            <ProductDescription description={product.description} productName={product.name} />
            {product.tags?.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-1.5">
                {product.tags.map((tag) => <Badge key={tag} variant="neutral">{tag}</Badge>)}
              </div>
            )}
          </Reveal>
        )}

        <ReviewSection productId={product.id} />

        {(related || []).length > 0 && (
          <section className="mt-14 border-t border-line pt-10">
            <h2 className="mb-6 text-2xl font-semibold text-fg sm:text-3xl">You may also like</h2>
            <ProductGrid products={related || []} />
          </section>
        )}
      </div>

      {/* Phone buy bar: takes over once the main buttons scroll away. */}
      <AnimatePresence>
        {!isOutOfStock && !actionsVisible && (
          <motion.div
            initial={{ transform: "translateY(110%)" }}
            animate={{ transform: "translateY(0%)" }}
            exit={{ transform: "translateY(110%)" }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface px-4 py-2.5 shadow-[0_-8px_24px_hsl(var(--shadow-color)/0.12)] md:hidden"
          >
            <div className="flex items-center gap-2.5">
              <div className="min-w-0 flex-1">
                <p className="tabular text-lg font-bold leading-tight text-price">{formatPrice(product.price)}</p>
                <p className="truncate text-xs text-muted">{selectedColor ?? product.name}</p>
              </div>
              {missingVariant ? (
                <Button type="button" onClick={handleAdd} className="h-12 px-5">{missingLabel}</Button>
              ) : (
                <>
                  <Button type="button" variant="outline" onClick={handleAdd} className="h-12 w-12 px-0!" aria-label={showAdded ? "Added to cart, add one more" : "Add to cart"}>
                    {showAdded ? <DrawnCheck /> : <ShoppingBag className="h-5 w-5" />}
                  </Button>
                  <Button type="button" onClick={handleBuyNow} className="h-12 px-6">Buy now</Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
