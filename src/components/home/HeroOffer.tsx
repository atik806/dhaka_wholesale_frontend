"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import useSWR from "swr";
import { Glint } from "@/src/components/motion/Glint";
import { Words } from "@/src/components/motion/Reveal";
import { RollingNumber } from "@/src/components/motion/RollingNumber";
import { fetchFlashSale } from "@/src/lib/api";
import { OFFER_POLL_MS } from "@/src/lib/constants";
import { prefersReducedMotion } from "@/src/lib/motion";
import { getCountdownParts, getOfferStatus, type FlashSale } from "@/src/lib/offers";
import { saleEndBadge } from "@/src/lib/promo-banner";
import { swing, type Hanging } from "@/src/lib/swing";

/** Longest delay a browser timer accepts. */
const MAX_TIMER_MS = 2_147_483_647;

/**
 * The sale that is running at this moment, or null. It changes by itself at the
 * second a sale starts or ends. `renderedAt` is the server's clock, so the first
 * render in the browser matches the page it was sent.
 */
export function useLiveSale(fallbackSale: FlashSale | null | undefined, renderedAt: number): FlashSale | null {
  const { data: sale } = useSWR("/offers", () => fetchFlashSale(), {
    fallbackData: fallbackSale ?? undefined,
    refreshInterval: OFFER_POLL_MS,
    revalidateOnFocus: true,
  });
  const [now, setNow] = useState(renderedAt);
  const starts = Date.parse(sale?.starts_at ?? "");
  const ends = Date.parse(sale?.ends_at ?? "");

  useEffect(() => {
    let timer: number | undefined;
    const tick = () => {
      const at = Date.now();
      setNow(at);
      const next = [starts, ends].filter((time) => time > at).sort((a, b) => a - b)[0];
      if (next !== undefined) timer = window.setTimeout(tick, Math.min(next - at + 50, MAX_TIMER_MS));
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [starts, ends]);

  return sale && getOfferStatus(sale, now) === "live" ? sale : null;
}

/** "20% off all products": the number hangs as a gold sign, the words follow. */
const HEADLINE = /^([\d০-৯]{1,2}%)\s+(.+)$/;

/** Thread lengths of the sign's characters, as parts of the first one. */
const THREADS = [1, 1.35, 0.85];

/** Where scraps of gold foil fly when the sign lands: x and y in rem, turn in degrees, size in px. */
const FOIL = [
  [-7, -3, 200, 9], [-5.5, 2.5, -160, 6], [-3.5, -5, 260, 7], [-1.5, 4, 180, 9], [0.5, -6, -220, 6], [2, 3.5, 240, 8],
  [4, -4.5, 160, 10], [6, 3, -260, 7], [8, -2.5, 210, 8], [10, 1.5, -190, 6], [11.5, -4, 230, 9], [-8.5, 0.5, -240, 7],
];

/** The name of the running sale, as the page's headline. */
export function OfferHeadline({ title }: { title: string }) {
  const signRef = useRef<HTMLSpanElement>(null);
  const [, number, words] = HEADLINE.exec(title) ?? [];

  /* The characters land one after the other, and swing when something brushes past. */
  useEffect(() => {
    const sign = signRef.current;
    if (!sign || prefersReducedMotion() || typeof sign.animate !== "function") return;
    const parts: Hanging[] = Array.from(sign.querySelectorAll<HTMLElement>("[data-swing]")).map((el) => ({ el, angles: [], speeds: [] }));
    const timers = parts.map((part, i) => window.setTimeout(() => swing(part, (i % 2 ? -1 : 1) * (62 - i * 9)), 430 + i * 130));
    const push = (event: PointerEvent) => {
      const force = event.type === "pointerdown" ? 60 : event.pointerType === "mouse" ? event.movementX * 0.8 : 0;
      if (Math.abs(force) < 1) return;
      for (const part of parts) {
        const box = part.el.getBoundingClientRect();
        const near = 1 - Math.abs(event.clientX - (box.left + box.width / 2)) / (box.width * 1.4);
        if (near > 0) swing(part, force * near);
      }
    };
    sign.addEventListener("pointermove", push);
    sign.addEventListener("pointerdown", push);
    return () => {
      timers.forEach(clearTimeout);
      parts.forEach((part) => part.play?.cancel());
      sign.removeEventListener("pointermove", push);
      sign.removeEventListener("pointerdown", push);
    };
  }, [number]);

  if (!number) return <h1 className="max-w-[14ch] text-[2.35rem] font-semibold leading-[1.05] text-accent sm:text-5xl lg:text-[3.35rem] xl:text-[3.9rem]"><Words now>{title}</Words></h1>;

  return (
    <h1 className="font-semibold text-brand-fg">
      <span className="sr-only">{title}</span>
      <span ref={signRef} aria-hidden="true" className="offer-sign">
        <span className="offer-glow" />
        {[...number].map((char, i) => (
          <span key={i} className="offer-drop" style={{ "--i": i, "--thread": THREADS[i % THREADS.length] } as CSSProperties}>
            <span className="offer-sway">
              <span data-swing className="offer-part">
                <span className="offer-thread" />
                <span className="offer-gold" data-char={char}>{char}</span>
              </span>
            </span>
          </span>
        ))}
        <span className="offer-foil">
          {FOIL.map(([x, y, turn, size], i) => <span key={i} style={{ "--x": `${x}rem`, "--y": `${y}rem`, "--turn": `${turn}deg`, "--size": `${size}px`, "--i": i } as CSSProperties} />)}
        </span>
        <Glint className="left-[14%] top-[52%]" delay={1100} size={30} />
        <Glint className="left-[52%] top-[46%]" delay={1700} size={22} />
        <Glint className="left-[82%] top-[70%]" delay={2200} size={26} />
      </span>
      <span aria-hidden="true" className="mt-3 block text-[2.35rem] leading-[1.05] sm:text-5xl lg:text-[3.1rem] xl:text-[3.6rem]" style={{ "--d": "700ms" } as CSSProperties}>
        <Words now>{words}</Words>
      </span>
    </h1>
  );
}

/** Time left, in four small windows, with the last day of the sale. */
export function OfferClock({ sale, renderedAt }: { sale: FlashSale; renderedAt: number }) {
  const [now, setNow] = useState(renderedAt);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const { days, hours, minutes, seconds } = getCountdownParts(sale.ends_at, now);
  const units = [[days, "days"], [hours, "hours"], [minutes, "min"], [seconds, "sec"]] as const;
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
      <div role="timer" aria-label={`${days} days, ${hours} hours and ${minutes} minutes left`} className="flex gap-2">
        {units.map(([value, unit], i) => (
          <span key={unit} aria-hidden="true" className="offer-window pop" style={{ "--d": `${820 + i * 90}ms` } as CSSProperties}>
            <RollingNumber value={String(value).padStart(2, "0")} className="text-[1.75rem] font-bold leading-none sm:text-[2rem]" />
            <span className="mt-1 text-xs font-medium text-brand-fg/75">{unit}</span>
          </span>
        ))}
      </div>
      <p className="enter text-base font-semibold text-accent" style={{ "--d": "2200ms" } as CSSProperties}>{saleEndBadge(sale.ends_at, { badge: "", title: sale.title })}</p>
    </div>
  );
}
