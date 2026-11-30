"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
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
  Check,
  PackageSearch,
  Zap,
} from "lucide-react";
import { ProductDescription, hasProductDetails } from "@/src/components/product/ProductDescription";
import Image from "@/src/components/ui/Image";
import { ProductGallery } from "@/src/components/product/ProductGallery";
import { ProductGrid } from "@/src/components/product/ProductGrid";
import { ReviewSection } from "@/src/components/product/ReviewSection";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { Badge } from "@/src/components/ui/Badge";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ProductDetailSkeleton } from "@/src/components/ui/Skeleton";
import { Rating } from "@/src/components/ui/Rating";
import { cn, colorImageIndex, formatPrice, slugify, swatchStyle } from "@/src/lib/utils";
import { useCartStore } from "@/src/store/useCartStore";
import { useToast } from "@/src/providers/ToastProvider";
import { useProduct, useRelatedProducts, useCategories } from "@/src/hooks/useApi";
import type { Product } from "@/src/types/product";
import { trackViewContent } from "@/src/lib/analytics";

const STOCK_LABEL = {
  "in-stock": "In stock",
  "low-stock": "Low stock — order soon",
  "out-of-stock": "Out of stock",
} as const;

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

  useEffect(() => {
    if (!justAdded) return;
    const t = window.setTimeout(() => setJustAdded(false), 2200);
    return () => window.clearTimeout(t);
  }, [justAdded]);

  const { data: product, isLoading, error, mutate } = useProduct(slug, initialProduct);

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

  if (error && !product) {
    return (
      <div className="container py-10">
        <EmptyState
          icon={<PackageSearch className="h-7 w-7 text-subtle" />}
          title="Something went wrong"
          description="We couldn't load this product. Please try again."
          actionLabel="Try again"
          onAction={() => mutate()}
        />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container py-10">
        <EmptyState
          icon={<PackageSearch className="h-7 w-7 text-subtle" />}
          title="Product not found"
          description="The product you're looking for doesn't exist or is no longer available."
          actionLabel="Back to shop"
          actionHref="/shop"
        />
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
  const discountPercent = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : null;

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
    if (isOutOfStock || missingVariant) return;
    addItem({
      product,
      quantity: effectiveQuantity,
      selectedSize,
      selectedColor,
    });
    setJustAdded(true);
    addToast(`${product.name} added to cart`, "success");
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-canvas"
    >
      <div className="container py-6 pb-24 sm:py-8 md:pb-8">
        <Breadcrumbs
          items={[
            { label: "Shop", href: "/shop" },
            { label: product.category, href: `/shop/${product.categorySlug ?? liveCategories.find((c) => c.name === product.category)?.slug ?? slugify(product.category)}` },
            { label: product.name },
          ]}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Gallery */}
          <div className="lg:col-span-7">
            <ProductGallery
              images={product.images}
              name={product.name}
              index={imageIndex}
              onIndexChange={setImageIndex}
            />
          </div>

          {/* Buy box */}
          <div className="lg:col-span-5">
            <Card padded className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="label-caps mb-1.5 text-subtle">{product.category}</p>
                  <h1 className="text-xl font-bold font-serif leading-tight text-fg sm:text-2xl">
                    {product.name}
                  </h1>
                </div>
                {discountPercent ? (
                  <Badge variant="sale" className="shrink-0">-{discountPercent}%</Badge>
                ) : product.isNew ? (
                  <Badge variant="new" className="shrink-0">New</Badge>
                ) : null}
              </div>

              <p className="mt-2 font-mono text-[11px] text-subtle">
                SKU {product.id.slice(0, 8).toUpperCase()}
              </p>

              <div className="mt-4 border-y border-line py-4">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="tabular text-3xl font-bold text-price">
                    {formatPrice(product.price)}
                  </span>
                  {product.originalPrice && (
                    <span className="tabular text-sm text-muted line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                  {product.originalPrice && (
                    <span className="tabular text-[13px] font-semibold text-sale">
                      Save {formatPrice(product.originalPrice - product.price)}
                    </span>
                  )}
                  <Rating value={product.rating} count={product.reviewCount} size="md" className="ml-auto self-center" />
                </div>

                <p
                  className={cn(
                    "mt-2 flex items-center gap-1.5 text-[13px] font-semibold",
                    isOutOfStock
                      ? "text-danger"
                      : product.stock === "low-stock"
                      ? "text-accent-text"
                      : "text-success",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      isOutOfStock
                        ? "bg-danger"
                        : product.stock === "low-stock"
                        ? "bg-accent"
                        : "bg-success",
                    )}
                  />
                  {STOCK_LABEL[product.stock]}
                </p>
              </div>

              {/* Sizes */}
              {product.variants?.sizes && (
                <div className="mt-4">
                  <p className="mb-2 text-[13px] font-semibold text-fg">Size</p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={selectedSize === size}
                        className={cn(
                          "min-w-11 rounded-md border px-3 py-2 text-[13px] font-semibold transition-colors",
                          selectedSize === size
                            ? "border-brand bg-brand text-brand-fg"
                            : "border-line-strong bg-surface text-fg hover:border-brand",
                        )}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Colors */}
              {product.variants?.colors && (
                <div className="mt-4">
                  <p className="mb-2 text-[13px] font-semibold text-fg">
                    Colour
                    {selectedColor && (
                      <span className="ml-1.5 font-normal text-muted">{selectedColor}</span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {product.variants.colors.map((color) => {
                      const selected = selectedColor === color.name;
                      // A colour with a linked photo shows that photo, so shoppers
                      // see the exact item even when the gallery is scrolled away.
                      return color.image ? (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => pickColor(color.name)}
                          aria-label={color.name}
                          aria-pressed={selected}
                          title={color.name}
                          className={cn(
                            "relative h-14 w-14 overflow-hidden rounded-lg border-2 bg-surface-2 transition-all",
                            selected
                              ? "border-accent ring-2 ring-accent/40"
                              : "border-line hover:border-line-strong",
                          )}
                        >
                          <Image src={color.image} alt="" fill sizes="56px" className="object-cover" />
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-surface shadow-sm"
                            style={swatchStyle(color)}
                          />
                        </button>
                      ) : (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => pickColor(color.name)}
                          aria-label={color.name}
                          aria-pressed={selected}
                          title={color.name}
                          className={cn(
                            "h-9 w-9 rounded-full border-2 transition-all",
                            selected
                              ? "border-accent ring-2 ring-accent/40"
                              : "border-line-strong hover:border-brand",
                          )}
                          style={swatchStyle(color)}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="mt-4">
                <p className="mb-2 text-[13px] font-semibold text-fg">Quantity</p>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center overflow-hidden rounded-md border border-line-strong bg-surface">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, effectiveQuantity - 1))}
                      disabled={isOutOfStock || effectiveQuantity <= 1}
                      aria-label="Decrease quantity"
                      className="flex h-11 w-11 items-center justify-center text-fg transition-colors hover:bg-surface-2 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span
                      aria-live="polite"
                      className="tabular w-12 border-x border-line text-center text-sm font-bold text-fg"
                    >
                      {isOutOfStock ? 0 : effectiveQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.min(effectiveQuantity + 1, maxQty))}
                      disabled={isOutOfStock || effectiveQuantity >= maxQty}
                      aria-label="Increase quantity"
                      className="flex h-11 w-11 items-center justify-center text-fg transition-colors hover:bg-surface-2 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="text-[13px] text-muted">
                    Total{" "}
                    <span className="tabular font-bold text-price">
                      {formatPrice(product.price * (isOutOfStock ? 0 : effectiveQuantity))}
                    </span>
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div ref={actionsRef} className="mt-5 flex items-center gap-2.5">
                <Button
                  type="button"
                  size="lg"
                  variant={isOutOfStock ? "outline" : showAdded ? "secondary" : "primary"}
                  onClick={handleAdd}
                  disabled={isOutOfStock || missingVariant}
                  aria-live="polite"
                  className="min-h-12 flex-1"
                >
                  {isOutOfStock ? (
                    "Sold out"
                  ) : missingVariant ? (
                    `Select ${needsSize ? "a size" : "a colour"}`
                  ) : showAdded ? (
                    <>
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                      Added to cart
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      Add to cart
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
                  aria-pressed={wishlisted}
                  className="h-12 w-12 shrink-0"
                >
                  <Heart className={cn("h-5 w-5", wishlisted && "fill-sale text-sale")} />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleShare}
                  aria-label="Share this product"
                  className="h-12 w-12 shrink-0"
                >
                  <Share2 className="h-5 w-5" />
                </Button>
              </div>

              {!isOutOfStock && (
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  onClick={handleBuyNow}
                  disabled={missingVariant}
                  className="mt-2.5 min-h-12 w-full"
                >
                  <Zap className="h-4 w-4" />
                  Buy now · Cash on delivery
                </Button>
              )}

              {/* Reassurance */}
              <ul className="mt-5 space-y-2 border-t border-line pt-4 text-[13px] text-muted">
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-success" />
                  <span>
                    <span className="font-semibold text-fg">Cash on delivery</span> available
                    nationwide
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Truck className="h-4 w-4 shrink-0 text-info" />
                  <span>
                    Delivered in <span className="font-semibold text-fg">24–48 hours</span> inside
                    Dhaka
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <RefreshCw className="h-4 w-4 shrink-0 text-subtle" />
                  <span>
                    <span className="font-semibold text-fg">7-day</span> exchange policy
                  </span>
                </li>
              </ul>
            </Card>
          </div>
        </div>

        {/* Description */}
        {(hasProductDetails(product.description, product.name) || product.tags?.length > 0) && (
          <section className="mt-8">
            <Card padded>
              <h2 className="mb-4 text-lg font-bold text-fg">Product details</h2>
              <ProductDescription description={product.description} productName={product.name} />
              {product.tags?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {product.tags.map((tag) => (
                    <Badge key={tag} variant="neutral">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>
          </section>
        )}

        <ReviewSection productId={product.id} />

        {(related || []).length > 0 && (
          <section className="mt-10 border-t border-line pt-8">
            <h2 className="mb-5 text-xl font-bold text-fg sm:text-2xl">
              You may also like
            </h2>
            <ProductGrid products={related || []} />
          </section>
        )}
      </div>

      {/* Phone buy bar, sits above the bottom nav */}
      {!isOutOfStock && (
        <div
          className={cn(
            "fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-line bg-surface/95 px-4 py-2.5 backdrop-blur md:hidden transition-[transform,opacity,visibility] duration-200",
            // Fade as well as slide: sliding alone leaves it peeking under the bottom nav.
            actionsVisible
              ? "pointer-events-none invisible translate-y-4 opacity-0"
              : "translate-y-0 opacity-100",
          )}
          aria-hidden={actionsVisible}
        >
          <div className="flex items-center gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="tabular text-lg font-bold leading-tight text-price">
                {formatPrice(product.price)}
              </p>
              {product.originalPrice && (
                <p className="tabular text-[11px] text-muted line-through">
                  {formatPrice(product.originalPrice)}
                </p>
              )}
            </div>
            <Button
              type="button"
              variant={showAdded ? "outline" : "primary"}
              onClick={handleAdd}
              disabled={missingVariant}
              tabIndex={actionsVisible ? -1 : 0}
              className="h-11 px-3"
              aria-label={showAdded ? "Added to cart" : "Add to cart"}
            >
              {showAdded ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <ShoppingBag className="h-4 w-4" />}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleBuyNow}
              disabled={missingVariant}
              tabIndex={actionsVisible ? -1 : 0}
              className="h-11 px-5"
            >
              {missingVariant ? `Select ${needsSize ? "size" : "colour"}` : "Buy now"}
            </Button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
