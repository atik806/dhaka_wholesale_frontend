"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ShieldCheck, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useCartHydrated, useCartStore } from "@/src/store/useCartStore";
import { useIsLoggedIn, useAuthHydrated } from "@/src/store/useAuthStore";
import { cn, formatPrice as fp } from "@/src/lib/utils";
import { QUOTE_REFRESH_MS, type DeliveryZone } from "@/src/lib/constants";
import {
  computeLocalCheckoutQuote,
  fetchCheckoutQuote,
  type CheckoutQuote,
} from "@/src/lib/auth-api";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { buttonClasses } from "@/src/components/ui/Button";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { AskOnWhatsApp } from "@/src/components/layout/ChatButtons";
import { CartLine, lineKey } from "@/src/components/cart/CartLine";
import { OrderTotals } from "@/src/components/cart/OrderTotals";
import { ZonePicker } from "@/src/components/cart/ZonePicker";
import { RollingNumber } from "@/src/components/motion/RollingNumber";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const cartHydrated = useCartHydrated();
  const totalItems = useCartStore((s) => s.totalItems);
  const authHydrated = useAuthHydrated();
  const isLoggedIn = useIsLoggedIn();
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>("inside_dhaka");
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");

  const cartSubtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (item.product.price || 0) * item.quantity,
        0,
      ),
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
    setQuoteLoading(authHydrated && isLoggedIn && items.length > 0);
  }

  // Zone-aware estimate: POST /checkout/quote when logged in; else local 80/120 + tax 0.
  useEffect(() => {
    if (items.length === 0 || !authHydrated || !isLoggedIn) return;

    let active = true;
    const quoteItems = items.map((i) => ({
      product_id: i.product.id,
      quantity: i.quantity,
    }));

    const loadQuote = () => {
      fetchCheckoutQuote(deliveryZone, quoteItems)
        .then((serverQuote) => {
          if (!active) return;
          // serverQuote is null only on network failure → keep the local estimate.
          setQuote(serverQuote ?? localQuote);
          setQuoteError("");
          setQuoteLoading(false);
        })
        .catch((err) => {
          // The server rejected the quote (e.g. invalid/deleted product).
          // Surface the reason instead of letting the user check out with a
          // locally-computed quote that claims can_checkout: true.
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
  }, [items, deliveryZone, localQuote, authHydrated, isLoggedIn]);

  const orderSummary = quote ?? localQuote;

  // Server-authoritative per-product unit price (from the quote). When the
  // server has priced the cart, line items must show that price, not the
  // snapshot stored in the cart — otherwise a stale/tampered client price
  // is displayed next to server-derived totals.
  const serverUnitPrice = useMemo(() => {
    const map = new Map<string, number>();
    (quote?.items || []).forEach((line) => {
      if (!map.has(line.product_id)) map.set(line.product_id, line.price);
    });
    return map;
  }, [quote]);

  const checkoutBlocked = !orderSummary.can_checkout || !!quoteError;

  if (!cartHydrated) return <CartSkeleton />;

  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] bg-canvas">
        <div className="container py-5 sm:py-8">
          <Breadcrumbs items={[{ label: "Cart" }]} />
          <EmptyState drawing="bag" page title="Your cart is empty" description="Pick a few pieces and they will show up here, ready to order." actionLabel="Browse products" actionHref="/shop" />
        </div>
      </div>
    );
  }

  const problem = quoteError || (orderSummary.fromServer && !orderSummary.can_checkout
    ? `Some items are unavailable${orderSummary.unavailable_items.length ? `: ${orderSummary.unavailable_items.map((u) => u.name).join(", ")}` : ""}.`
    : "");
  const checkoutLink = (label: string, className: string) =>
    checkoutBlocked ? (
      <button type="button" disabled title={problem || undefined} className={buttonClasses({ size: "lg", className })}>{label}</button>
    ) : (
      <Link href="/checkout" className={buttonClasses({ size: "lg", className: `sheen group ${className}` })}>
        {label}
        <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-soft group-hover:translate-x-1" />
      </Link>
    );

  return (
    <div className="min-h-screen bg-canvas">
      <div className="container py-5 pb-28 sm:py-8 lg:pb-16">
        <Breadcrumbs items={[{ label: "Cart" }]} />
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h1 className="flex items-baseline gap-3 text-4xl font-semibold leading-tight text-fg sm:text-5xl">
            Your cart
            <span className="tabular font-sans text-lg font-medium tracking-normal text-muted">{totalItems()} {totalItems() === 1 ? "item" : "items"}</span>
          </h1>
          <Link href="/shop" className="link-draw pb-0.5 text-sm font-semibold text-link">Keep shopping</Link>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
          <ul className="min-w-0 rounded-2xl bg-surface px-4 shadow-[0_0_0_1px_var(--line)] sm:px-6">
            <AnimatePresence initial={false}>
              {items.map((item) => <CartLine key={lineKey(item)} item={item} unitPrice={serverUnitPrice.get(item.product.id) ?? item.product.price} />)}
            </AnimatePresence>
          </ul>

          <section aria-label="Order summary" className="rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_var(--line)] sm:p-6 lg:sticky lg:top-32">
            <p className="mb-2.5 text-[15px] font-semibold text-fg">Where is it going?</p>
            <ZonePicker id="cart" zone={deliveryZone} onChange={setDeliveryZone} />
            <div className={cn("mt-6 transition-opacity duration-200", quoteLoading && "opacity-60")} aria-busy={quoteLoading}>
              <OrderTotals quote={orderSummary} zone={deliveryZone} />
            </div>
            {problem && <p role="alert" className="enter mt-4 break-words rounded-lg bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger">{problem}</p>}
            <div className="mt-6 max-lg:hidden">{checkoutLink("Go to checkout", "h-14 w-full")}</div>
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted"><ShieldCheck className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />Check the parcel first, then pay in cash</p>
            <AskOnWhatsApp className="mx-auto mt-3">Need help? Message us</AskOnWhatsApp>
          </section>
        </div>
      </div>

      {/* Phones and tablets: total and checkout stay in reach above the bottom bar. */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface shadow-[0_-8px_24px_hsl(var(--shadow-color)/0.12)] md:bottom-0 lg:hidden">
        <div className="container flex items-center gap-4 py-2.5">
          <div className="shrink-0">
            <p className="text-xs text-muted">Total with delivery</p>
            <RollingNumber value={fp(orderSummary.total)} className="text-xl font-bold leading-tight text-price" />
          </div>
          {checkoutLink("Checkout", "min-w-0 flex-1")}
        </div>
      </div>
    </div>
  );
}

/** Shown until the saved cart has been read, so a full cart never flashes as empty. */
function CartSkeleton() {
  return (
    <div className="container min-h-[70vh] py-8" aria-label="Loading your cart">
      <Skeleton className="mb-8 h-11 w-52" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}
