"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import Image from "@/src/components/ui/Image";
import { useCartHydrated, useCartStore } from "@/src/store/useCartStore";
import { useIsLoggedIn, useAuthHydrated, useAuthStore } from "@/src/store/useAuthStore";
import { Button } from "@/src/components/ui/Button";
import { Textarea } from "@/src/components/ui/Field";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { lineKey } from "@/src/components/cart/CartLine";
import { OrderTotals } from "@/src/components/cart/OrderTotals";
import { RollingNumber } from "@/src/components/motion/RollingNumber";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { AskOnWhatsApp } from "@/src/components/layout/ChatButtons";
import { ParcelRoute } from "@/src/components/checkout/ParcelRoute";
import { ShippingForm, SHIPPING_FIELD_COUNT, SHIPPING_FIELD_ID } from "@/src/components/checkout/ShippingForm";
import type { ShippingFormValues } from "@/src/components/checkout/ShippingForm";
import { PaymentForm } from "@/src/components/checkout/PaymentForm";
import { CouponEntry } from "@/src/components/checkout/CouponEntry";
import { OrderComplete } from "@/src/components/checkout/OrderComplete";
import { API_BASE, QUOTE_REFRESH_MS, type DeliveryZone } from "@/src/lib/constants";
import {
  authFetch,
  computeLocalCheckoutQuote,
  fetchCheckoutQuote,
  type CheckoutQuote,
} from "@/src/lib/auth-api";
import { nudge } from "@/src/lib/motion";
import { cn, formatPrice, variantImage } from "@/src/lib/utils";
import { createCheckoutKeyStore } from "@/src/lib/order-pricing";
import { validateShipping } from "@/src/lib/checkout-validation";
import { trackInitiateCheckout, trackPurchase, type TrackedItem } from "@/src/lib/analytics";

/** Matches ORDER_NOTE_MAX in the backend orders service. */
const ORDER_NOTE_MAX = 500;

export default function CheckoutPage() {
  const authHydrated = useAuthHydrated();
  const cartHydrated = useCartHydrated();
  if (!authHydrated || !cartHydrated) {
    return (
      <div className="container min-h-[70vh] py-8" aria-label="Loading checkout">
        <Skeleton className="mb-8 h-11 w-52" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-12">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  // Mounted once the saved user and cart are known, so the form starts filled in.
  return <Checkout />;
}

function Checkout() {
  const authHydrated = useAuthHydrated();
  const isLoggedIn = useIsLoggedIn();
  const user = useAuthStore((s) => s.user);
  const [completed, setCompleted] = useState(false);
  const [orderId, setOrderId] = useState<string | undefined>();
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState("");
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const [shipping, setShipping] = useState<ShippingFormValues>({
    // One name field: a saved first + last name is shown together.
    firstName: [user?.shipping_address?.firstName, user?.shipping_address?.lastName]
      .filter(Boolean)
      .join(" "),
    lastName: "",
    email: user?.shipping_address?.email || user?.email || "",
    phone: user?.shipping_address?.phone || "",
    address: user?.shipping_address?.address || "",
    city: user?.shipping_address?.city || "",
    zipCode: user?.shipping_address?.zipCode || "",
  });
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>("inside_dhaka");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  // Same request → same key, so a retry after a timeout cannot place a
  // second order; the server replays the first one instead.
  const [checkoutKeys] = useState(() => createCheckoutKeyStore());

  const outOfStockInCart = useMemo(
    () => items.filter((i) => i.product.stock === "out-of-stock"),
    [items],
  );

  const cartSubtotal = useMemo(
    () => items.reduce((sum, i) => sum + (i.product.price || 0) * i.quantity, 0),
    [items],
  );

  const localQuote = useMemo(
    () => computeLocalCheckoutQuote(cartSubtotal, deliveryZone),
    [cartSubtotal, deliveryZone],
  );

  // Reset the quote back to the local estimate whenever the cart, auth state,
  // or delivery zone changes. This runs during render (React's "adjusting
  // state when props change" pattern) so no effect needs to sync it.
  const quoteResetKey = [
    authHydrated ? "h" : "nh",
    isLoggedIn ? "in" : "out",
    deliveryZone,
    couponCode,
    items
      .map(
        (i) =>
          `${i.product.id}:${i.quantity}:${i.product.price}:${i.selectedSize ?? ""}:${i.selectedColor ?? ""}`,
      )
      .join("|"),
  ].join(":");
  const [prevQuoteKey, setPrevQuoteKey] = useState(quoteResetKey);
  if (prevQuoteKey !== quoteResetKey) {
    setPrevQuoteKey(quoteResetKey);
    setQuote(null);
    setQuoteError("");
    setQuoteLoading(authHydrated && items.length > 0);
  }

  // POST /api/checkout/quote — use data.total / shipping_cost / tax (never invent 8%).
  const trackedItems = useMemo<TrackedItem[]>(
    () =>
      items.map((i) => ({
        id: i.product.id,
        name: i.product.name,
        price: i.product.price,
        quantity: i.quantity,
      })),
    [items],
  );
  // One InitiateCheckout per visit to the checkout page with a non-empty cart.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || trackedItems.length === 0) return;
    trackInitiateCheckout(trackedItems);
    checkoutTracked.current = true;
  }, [trackedItems]);

  // Guests (no account) are quoted by the guest endpoint with the same rules.
  const isGuest = authHydrated && !isLoggedIn;

  useEffect(() => {
    if (!authHydrated || items.length === 0) return;

    let active = true;
    const quoteItems = items.map((i) => ({
      product_id: i.product.id,
      quantity: i.quantity,
      selected_size: i.selectedSize || null,
      selected_color: i.selectedColor || null,
    }));

    const loadQuote = () => {
      fetchCheckoutQuote(deliveryZone, quoteItems, couponCode, isGuest)
        .then((serverQuote) => {
          if (!active) return;
          setQuote(serverQuote ?? localQuote);
          setQuoteError(serverQuote ? "" : "Could not confirm checkout totals. Please try again.");
          setQuoteLoading(false);
        })
        .catch((err) => {
          // The server rejected the quote (invalid/deleted product). Do not
          // fall back to a local estimate that claims can_checkout: true.
          if (!active) return;
          setQuote(localQuote);
          setQuoteError(
            err instanceof Error ? err.message : "Could not confirm your items",
          );
          setQuoteLoading(false);
        });
    };
    const timer = window.setTimeout(loadQuote, 250);
    const refresh = window.setInterval(loadQuote, QUOTE_REFRESH_MS);

    return () => {
      active = false;
      window.clearTimeout(timer);
      window.clearInterval(refresh);
    };
  }, [authHydrated, isGuest, items, deliveryZone, localQuote, couponCode]);

  const applyCoupon = async (code: string) => {
    setCouponBusy(true);
    try {
      const result = await fetchCheckoutQuote(deliveryZone, items.map((item) => ({ product_id: item.product.id, quantity: item.quantity, selected_size: item.selectedSize || null, selected_color: item.selectedColor || null })), code, isGuest);
      if (!result) throw new Error("Could not verify coupon. Please try again.");
      setCouponCode(code); setQuote(result); setQuoteError("");
    } finally { setCouponBusy(false); }
  };

  const orderSummary = quote ?? localQuote;
  const quoteBlocksCheckout =
    orderSummary.fromServer && orderSummary.can_checkout === false;
  const quoteRejected = !!quoteError;

  const fieldsLeft = Object.keys(validateShipping(shipping)).length;

  const handlePlaceOrder = useCallback(async () => {
    if (quoteLoading || couponBusy || !orderSummary.fromServer || quoteRejected) {
      setPlaceError("Please wait for confirmed checkout totals or remove the invalid coupon.");
      return;
    }
    const errs = validateShipping(shipping);
    setErrors(errs);
    const firstProblem = Object.keys(errs)[0];
    if (firstProblem) {
      // On phones the form is scrolled away by the time this is tapped.
      const field = document.getElementById(SHIPPING_FIELD_ID(firstProblem));
      nudge(field?.parentElement ?? null);
      field?.focus({ preventScroll: true });
      return;
    }

    if (outOfStockInCart.length > 0) {
      setPlaceError(
        `Remove out-of-stock items before checkout: ${outOfStockInCart.map((i) => i.product.name).join(", ")}`,
      );
      return;
    }
    if (quoteBlocksCheckout) {
      const names = orderSummary.unavailable_items.map((u) => u.name).join(", ");
      setPlaceError(
        names
          ? `Some items are unavailable: ${names}`
          : "Some items are unavailable. Update your cart before checkout.",
      );
      return;
    }

    setPlacing(true);
    setPlaceError("");
    try {
      const request = {
        expected_total: orderSummary.total,
        coupon_code: couponCode || undefined,
        // City is not asked for; the delivery area stands in for it.
        shipping_address: {
          ...shipping,
          firstName: shipping.firstName.trim(),
          lastName: "",
          city: deliveryZone === "inside_dhaka" ? "Dhaka" : "Outside Dhaka",
        },
        payment_method: "cod",
        delivery_zone: deliveryZone,
        notes: note.trim() || undefined,
        items: items.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
          selected_size: i.selectedSize || null,
          selected_color: i.selectedColor || null,
        })),
      };
      const body = { ...request, idempotency_key: checkoutKeys.keyFor(JSON.stringify(request)) };
      const init: RequestInit = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      };
      const res = isGuest
        ? await fetch(`${API_BASE}/orders/guest-checkout`, init)
        : await authFetch(`${API_BASE}/orders/checkout`, init);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to place order");
      }
      const json = await res.json();
      const created = json.data ?? json;
      if (!isGuest) useAuthStore.getState().updateUser({ shipping_address: shipping });
      checkoutKeys.reset();
      if (created?.id) {
        trackPurchase(created.id, Number(created.total) || orderSummary.total, trackedItems);
      }
      clearCart();
      setOrderId(created?.id);
      setCompleted(true);
    } catch (e) {
      setPlaceError(e instanceof Error ? e.message : "Something went wrong");
      const refreshed = await fetchCheckoutQuote(deliveryZone, items.map((item) => ({ product_id: item.product.id, quantity: item.quantity, selected_size: item.selectedSize || null, selected_color: item.selectedColor || null })), couponCode, isGuest).catch(() => null);
      if (refreshed) setQuote(refreshed);
    } finally {
      setPlacing(false);
    }
  }, [
    shipping,
    deliveryZone,
    items,
    clearCart,
    outOfStockInCart,
    quoteBlocksCheckout,
    orderSummary.unavailable_items,
    couponCode,
    quoteLoading,
    couponBusy,
    orderSummary.fromServer,
    orderSummary.total,
    quoteRejected,
    checkoutKeys,
    isGuest,
    trackedItems,
    note,
  ]);

  if (completed) {
    return <OrderComplete orderId={orderId} guest={isGuest} />;
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] bg-canvas">
        <div className="container py-5 sm:py-8">
          <Breadcrumbs items={[{ label: "Checkout" }]} />
          <EmptyState drawing="bag" page title="Your cart is empty" description="Add a few pieces first, then come back here to order them." actionLabel="Browse products" actionHref="/shop" />
        </div>
      </div>
    );
  }

  const blocked = outOfStockInCart.length > 0 || quoteBlocksCheckout || quoteRejected || quoteLoading || couponBusy || !orderSummary.fromServer;
  const unavailable = quoteBlocksCheckout
    ? orderSummary.unavailable_items.map((u) => u.name)
    : outOfStockInCart.map((i) => i.product.name);
  // The server's price wins over the one saved when the item was added.
  const unitPrice = (product: { id: string; price: number }) =>
    orderSummary.items.find((line) => line.product_id === product.id)?.price ?? product.price;
  const placeButton = (className: string) => (
    <Button className={`sheen ${className}`} size="lg" loading={placing} onClick={handlePlaceOrder} disabled={placing || blocked}>
      {placing ? "Placing your order" : "Place order"}
    </Button>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <div className="container py-5 pb-32 sm:py-8 lg:pb-16">
        <Breadcrumbs items={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]} />

        <div className="mb-7 grid items-end gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
          <div>
            <h1 className="text-4xl font-semibold leading-tight text-fg sm:text-5xl">Checkout</h1>
            {isGuest && (
              <p className="mt-1.5 text-[15px] text-muted">
                No account needed. <Link href="/login?redirect=/checkout" className="font-semibold text-link underline underline-offset-4">Sign in</Link> if you want to follow your orders later.
              </p>
            )}
          </div>
          <ParcelRoute progress={(SHIPPING_FIELD_COUNT - Math.min(fieldsLeft, SHIPPING_FIELD_COUNT)) / SHIPPING_FIELD_COUNT} label="Checkout progress" className="text-fg" />
        </div>

        {(unavailable.length > 0 || quoteBlocksCheckout || quoteRejected) && (
          <div role="alert" className="enter mb-6 flex items-start gap-3 rounded-xl bg-danger-soft p-4 text-[15px] text-fg">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
            <p className="min-w-0 break-words">
              {quoteRejected ? quoteError : <>Out of stock: {unavailable.join(", ") || "some items"}.</>}{" "}
              <Link href="/cart" className="font-semibold text-danger underline underline-offset-2">Change your cart</Link>
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-12">
          <div className="min-w-0 space-y-9 rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_var(--line)] sm:p-8">
            <section aria-labelledby="where">
              <h2 id="where" className="mb-5 text-2xl font-semibold text-fg">Where should it go?</h2>
              <ShippingForm values={shipping} onChange={setShipping} errors={errors} deliveryZone={deliveryZone} onDeliveryZoneChange={setDeliveryZone} />
            </section>
            <section aria-labelledby="extra">
              <h2 id="extra" className="mb-4 text-2xl font-semibold text-fg">Anything we should know?</h2>
              <Textarea
                label="Message for us (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={ORDER_NOTE_MAX}
                rows={3}
                placeholder="e.g. Please call before delivery. Near the mosque gate."
                hint={note ? `${note.length}/${ORDER_NOTE_MAX}` : undefined}
                className="text-base! sm:text-[15px]!"
              />
            </section>
            <section aria-labelledby="pay">
              <h2 id="pay" className="mb-4 text-2xl font-semibold text-fg">How you pay</h2>
              <PaymentForm />
            </section>
          </div>

          <section aria-label="Order summary" className="rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_var(--line)] sm:p-6 lg:sticky lg:top-32">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="text-2xl font-semibold text-fg">Your order</h2>
              <Link href="/cart" className="link-draw pb-0.5 text-sm font-semibold text-link">Edit</Link>
            </div>
            <ul className="-mr-2 max-h-72 divide-y divide-line overflow-y-auto pr-2">
              {items.map((item) => (
                <li key={lineKey(item)} className="flex items-center gap-3.5 py-3">
                  <span className="relative h-16 w-[3.2rem] shrink-0 overflow-hidden rounded-lg bg-surface-2">
                    <Image src={variantImage(item.product, item.selectedColor)} alt="" fill className="object-cover" sizes="52px" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-medium leading-snug text-fg">{item.product.name}</span>
                    <span className="tabular mt-0.5 block text-[13px] text-muted">{[item.selectedSize, item.selectedColor, `${item.quantity} × ${formatPrice(unitPrice(item.product))}`].filter(Boolean).join(", ")}</span>
                  </span>
                  <span className="tabular shrink-0 text-sm font-semibold text-price">{formatPrice(unitPrice(item.product) * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 border-t border-line pt-5">
              <CouponEntry code={couponCode} disabled={placing || couponBusy} onApply={applyCoupon} onRemove={() => setCouponCode("")} />
              <div className={cn("transition-opacity duration-200", quoteLoading && "opacity-60")} aria-busy={quoteLoading}>
                <OrderTotals quote={orderSummary} zone={deliveryZone} totalLabel="Pay on delivery" />
              </div>
              {placeError && <p role="alert" className="enter mt-4 break-words rounded-lg bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger max-lg:hidden">{placeError}</p>}
              <div className="mt-6 max-lg:hidden">{placeButton("h-14 w-full")}</div>
              <AskOnWhatsApp className="mx-auto mt-5">Need help? Message us</AskOnWhatsApp>
            </div>
          </section>
        </div>
      </div>

      {/* Phones and tablets: total and the order button stay in reach. */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface shadow-[0_-8px_24px_hsl(var(--shadow-color)/0.12)] md:bottom-0 lg:hidden">
        <div className="container py-2.5">
          {placeError && <p role="alert" className="mb-2 break-words text-sm font-medium text-danger">{placeError}</p>}
          <div className="flex items-center gap-4">
            <div className="shrink-0">
              <p className="text-xs text-muted">Pay on delivery</p>
              <RollingNumber value={formatPrice(orderSummary.total)} className="text-xl font-bold leading-tight text-price" />
            </div>
            {placeButton("min-w-0 flex-1")}
          </div>
        </div>
      </div>
    </div>
  );
}
