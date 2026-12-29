"use client";

import { useCallback, useEffect, useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, RefreshCw, ShieldCheck, Truck, Wallet } from "lucide-react";
import Image from "@/src/components/ui/Image";
import Link from "next/link";
import { buttonClasses } from "@/src/components/ui/Button";
import { Words } from "@/src/components/motion/Reveal";
import { Glint } from "@/src/components/motion/Glint";
import { OfferClock, OfferHeadline, useLiveSale } from "@/src/components/home/HeroOffer";
import { useFeaturedProducts } from "@/src/hooks/useApi";
import { prefersReducedMotion } from "@/src/lib/motion";
import type { FlashSale } from "@/src/lib/offers";
import { swing, type Hanging } from "@/src/lib/swing";
import { formatPrice, safeImage, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import type { Product } from "@/src/types/product";

// The home page's single trust row. The header bar and footer cover other pages.
const HIGHLIGHTS = [
  { icon: Wallet, label: "Cash on delivery", detail: "Inspect first, then pay" },
  { icon: Truck, label: "Flat shipping", detail: "৳80 in Dhaka · ৳120 outside" },
  { icon: RefreshCw, label: "7-day exchange", detail: "For damaged or wrong items" },
  { icon: ShieldCheck, label: "Genuine products", detail: "Sourced direct from suppliers" },
];

/** Thread lengths in px, so the cards hang unevenly like stock on a real rail. */
const THREADS = [34, 74, 46, 92, 38, 68, 52, 84];
/** Cards the first screen shows. Only these sparkle; other photos load when the rail is scrolled. */
const EAGER = 4; // the first two, all a phone shows, also get priority

/** Shown only when the catalogue cannot be reached. */
const FALLBACK = [{ id: "shop", href: "/shop", image: "/og-home.jpg", name: "Browse the collection", price: null, was: null }];

interface HeroSectionProps {
  /** Server-rendered featured products; SWR keeps their prices fresh. */
  fallbackData?: Product[];
  /** The sale as the server last knew it, and when that was, so a running offer is in the first paint. */
  fallbackSale?: FlashSale | null;
  renderedAt?: number;
}

/**
 * The rail's cards behave like small pendulums. A pointer brushing past, a
 * swipe or the arrow buttons push them, and they settle.
 */
function useSwing(count: number) {
  const scrollerRef = useRef<HTMLUListElement>(null);
  const pushRef = useRef<(force: number, near?: number) => void>(() => {});

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || prefersReducedMotion() || typeof scroller.animate !== "function") return;
    const cards: Hanging[] = Array.from(scroller.querySelectorAll<HTMLElement>("[data-swing]")).map((el) => ({ el, angles: [], speeds: [] }));

    pushRef.current = (force, near) => {
      const shares = cards.map(({ el }) => {
        if (near === undefined) return 1;
        const r = el.getBoundingClientRect();
        return Math.max(0, 1 - Math.abs(near - (r.left + r.width / 2)) / r.width);
      });
      cards.forEach((card, i) => shares[i] > 0 && swing(card, force * shares[i]));
    };

    // Each card lands with its own little swing.
    const timers = cards.map((card, i) => window.setTimeout(() => swing(card, (i % 2 ? 1 : -1) * (46 - i * 3)), 260 + i * 90));

    let lastLeft = scroller.scrollLeft;
    let scrolling: number | undefined;
    const onScroll = () => {
      scrolling ??= window.setTimeout(() => {
        scrolling = undefined;
        const delta = scroller.scrollLeft - lastLeft;
        lastLeft = scroller.scrollLeft;
        if (delta) pushRef.current(Math.max(-40, Math.min(40, delta * 0.5)));
      }, 120);
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(scrolling);
      cards.forEach((card) => card.play?.cancel());
      scroller.removeEventListener("scroll", onScroll);
      pushRef.current = () => {};
    };
  }, [count]);

  const brush = useCallback((event: React.PointerEvent) => {
    if (event.pointerType === "mouse" && Math.abs(event.movementX) > 1) pushRef.current(event.movementX * 0.55, event.clientX);
  }, []);
  const slide = useCallback((direction: 1 | -1) => {
    scrollerRef.current?.scrollBy({ left: direction * 260, behavior: "smooth" });
    pushRef.current(direction * -30);
  }, []);

  return { scrollerRef, brush, slide };
}

export function HeroSection({ fallbackData, fallbackSale, renderedAt = 0 }: HeroSectionProps = {}) {
  const sale = useLiveSale(fallbackSale, renderedAt);
  const { data } = useFeaturedProducts(fallbackData);
  const products = data ?? fallbackData ?? [];
  const cards = products.length
    ? products.map((p) => ({ id: p.id, href: `/product/${p.slug}`, image: safeImage(p.images), name: p.name, price: p.price as number | null, was: p.originalPrice && p.originalPrice > p.price ? p.originalPrice : null }))
    : FALLBACK;
  const lowest = products.length ? Math.min(...products.map((p) => p.price)) : null;
  const { scrollerRef, brush, slide } = useSwing(cards.length);

  const moveLight = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const r = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--light-x", `${((event.clientX - r.left) / r.width) * 100}%`);
    event.currentTarget.style.setProperty("--light-y", `${((event.clientY - r.top) / r.height) * 60}%`);
  };

  return (
    <section aria-label="Welcome">
      <div className="velvet relative overflow-hidden" onPointerMove={moveLight}>
        <div className="container grid gap-y-2 lg:min-h-[35rem] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-12 xl:min-h-[38rem]">
          <div className="relative z-10 flex flex-col justify-center pb-6 pt-10 sm:pt-14 lg:py-16">
            {/* While a sale runs, its name and time left stand in for the usual headline. */}
            {sale ? (
              <>
                <OfferHeadline title={sale.title} />
                <OfferClock sale={sale} renderedAt={renderedAt} />
              </>
            ) : (
              <h1 className="max-w-[14ch] text-[2.35rem] font-semibold leading-[1.05] text-brand-fg sm:text-5xl lg:text-[3.35rem] xl:text-[3.9rem]">
                <Words now>Fashion Accessories at wholesale prices</Words>
              </h1>
            )}
            <p className="enter mt-5 max-w-[42ch] text-base leading-relaxed text-brand-fg/80 sm:text-[17px]" style={{ "--d": "380ms" } as React.CSSProperties}>
              {sale ? "Prices are already reduced" : "Sourced direct from suppliers"}{lowest ? <>, from <span className="tabular font-semibold text-accent">{formatPrice(lowest)}</span> a piece</> : null}. Order online and pay cash when the parcel reaches your door.
            </p>
            <div className="enter mt-7 flex flex-wrap items-center gap-x-6 gap-y-4" style={{ "--d": "480ms" } as React.CSSProperties}>
              <Link href={sale ? "/offers" : "/shop"} className={buttonClasses({ size: "lg", className: "sheen group" })}>
                {sale ? "Shop the offer" : "Shop all products"}
                <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-soft group-hover:translate-x-1" />
              </Link>
              <Link href="/shop?sort=newest" className="link-draw pb-1 text-[15px] font-semibold text-brand-fg">
                See new arrivals
              </Link>
            </div>
          </div>

          {/* The rail. It runs off the right edge of the screen at every width. */}
          <div className="relative -mx-4 min-w-0 self-start sm:-mx-6 lg:mx-0 lg:-mr-8 2xl:mr-[calc((100vw-100%)/-24)]" onPointerMove={brush}>
            <div aria-hidden="true" className="absolute -right-[50vw] left-4 top-5 z-10 h-[7px] rounded-full bg-[linear-gradient(180deg,#ffe0a1,#f5a300_42%,#8f5c00)] shadow-[0_6px_14px_rgb(0_0_0/0.45)] sm:left-6 lg:left-0" />
            <ul
              ref={scrollerRef}
              aria-label="Featured products"
              className="scrollbar-none flex snap-x snap-proximity scroll-px-8 gap-4 overflow-x-auto overscroll-x-contain px-8 pb-10 pt-[26px] sm:gap-5 lg:pb-14 lg:pl-8"
            >
              {cards.map((card, i) => (
                <li key={card.id} className="hang-in shrink-0 snap-start" style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
                  <div data-swing className="origin-top">
                    <span aria-hidden="true" className="mx-auto block w-px bg-gradient-to-b from-accent to-brand-fg/70" style={{ height: THREADS[i % THREADS.length] }} />
                    {/* A retail display card: white in both themes, like the real ones. */}
                    <Link
                      href={card.href}
                      className="group relative -mt-2 block w-[10.5rem] rounded-xl bg-white p-2.5 pt-7 text-[#16202a] shadow-[0_22px_44px_rgb(0_0_0/0.42)] transition-[translate,box-shadow] duration-300 ease-soft hover:translate-y-1.5 hover:shadow-[0_30px_54px_rgb(0_0_0/0.5)] sm:w-[12.25rem] xl:w-[13rem]"
                    >
                      <span aria-hidden="true" className="absolute left-1/2 top-2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-brand-deep shadow-[inset_0_2px_3px_rgb(0_0_0/0.8)]" />
                      <span className="relative block aspect-[4/5] overflow-hidden rounded-lg bg-[#e4e9ef]">
                        <Image
                          src={card.image}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 168px, 208px"
                          placeholder="blur"
                          blurDataURL={IMAGE_BLUR_PLACEHOLDER}
                          loading={i < EAGER ? "eager" : "lazy"}
                          fetchPriority={i < 2 ? "high" : "auto"}
                          className="object-cover transition-transform duration-700 ease-soft group-hover:scale-[1.07]"
                        />
                        {i < EAGER && (
                          <>
                            <Glint className="left-[58%] top-[30%]" delay={400 + i * 350} size={18} />
                            <Glint className="left-[32%] top-[54%]" delay={850 + i * 260} size={12} />
                          </>
                        )}
                      </span>
                      <span className="mt-2.5 block line-clamp-2 min-h-[2.1rem] text-[13px] font-medium leading-snug">{card.name}</span>
                      <span className="mt-1 flex items-center justify-between pb-0.5">
                        <span className="tabular flex items-baseline gap-1.5 text-base font-bold">
                          {card.price === null ? "Shop" : formatPrice(card.price)}
                          {card.was && <s className="text-[13px] font-medium text-[#5b6873]"><span className="sr-only">Normally </span>{formatPrice(card.was)}</s>}
                        </span>
                        <ArrowRight aria-hidden="true" className="h-4 w-4 -translate-x-1.5 opacity-0 transition duration-300 ease-soft group-hover:translate-x-0 group-hover:opacity-100" />
                      </span>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
            {cards.length > 3 && (
              <div className="absolute bottom-3 left-8 hidden gap-2 lg:flex">
                <RailButton label="Previous products" onClick={() => slide(-1)}><ChevronLeft className="h-5 w-5" /></RailButton>
                <RailButton label="More products" onClick={() => slide(1)}><ChevronRight className="h-5 w-5" /></RailButton>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="border-b border-line bg-surface">
        <ul className="container grid grid-cols-2 gap-x-4 gap-y-4 py-5 lg:grid-cols-4">
          {HIGHLIGHTS.map(({ icon: Icon, label, detail }, i) => (
            <li key={label} className="enter flex items-center gap-3" style={{ "--d": `${560 + i * 80}ms` } as React.CSSProperties}>
              <Icon className="h-6 w-6 shrink-0 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-tight text-fg">{label}</span>
                <span className="tabular mt-0.5 block text-xs leading-snug text-muted">{detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function RailButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-fg/25 text-brand-fg transition duration-200 hover:border-accent hover:bg-accent hover:text-accent-fg active:scale-90"
    >
      {children}
    </button>
  );
}
