"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { RollingNumber } from "@/src/components/motion/RollingNumber";
import { Reveal } from "@/src/components/motion/Reveal";
import { usePromoBanner } from "@/src/hooks/useApi";
import { fetchFlashSale, type PromoBannerData } from "@/src/lib/api";
import { OFFER_POLL_MS } from "@/src/lib/constants";
import { getCountdownParts, getOfferStatus, type FlashSale } from "@/src/lib/offers";
import { safePromoLink } from "@/src/lib/utils";
import { announcesSale, normalizePromoBanner, saleEndBadge, type PromoBannerSettings } from "@/src/lib/promo-banner";

interface PromoBannerProps {
  /** Server-rendered data so the banner paints instantly; SWR revalidates in the background. */
  fallbackData?: PromoBannerData | null;
  /** The sale as the server last knew it, so a running offer shows without waiting for the API. */
  fallbackSale?: FlashSale | null;
}

/** The current promotion as a big marigold coupon. */
export function PromoBanner({ fallbackData, fallbackSale }: PromoBannerProps) {
  const { data: fetched } = usePromoBanner(fallbackData);
  const { data: flashSale } = useSWR("/offers", () => fetchFlashSale(), {
    fallbackData: fallbackSale ?? undefined,
    revalidateOnMount: true,
    refreshInterval: OFFER_POLL_MS,
    revalidateOnFocus: true,
  });
  const [now, setNow] = useState<number | null>(null);

  const raw = (fetched ?? null) as
    (PromoBannerData & { data?: PromoBannerData }) | null;
  const payload =
    raw && typeof raw === "object" && "data" in raw && raw.data
      ? raw.data
      : raw;
  const promo = normalizePromoBanner(payload);
  // Offers may supply a countdown for an offers link. Saved banner content and
  // visibility always belong to Site Settings, even when a sale is configured.
  const forSale = announcesSale(promo.button_link);
  const sale = forSale ? flashSale : null;
  const hasSaleWindow = Boolean(
    sale?.enabled && sale.starts_at && sale.ends_at,
  );

  useEffect(() => {
    if (!hasSaleWindow) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1_000);
    return () => window.clearInterval(timer);
  }, [hasSaleWindow]);

  if (!payload || !promo.enabled) return null;
  // An offer card exists only while its sale is known to be running: not before
  // it starts, not from the second it ends, and not while the answer is loading.
  const live = Boolean(sale && now !== null && getOfferStatus(sale, now) === "live");
  if (forSale && !live) return null;

  const countdown = live && sale && now !== null ? getCountdownParts(sale.ends_at, now) : null;
  // A live sale states its own end date, so the badge never goes stale when
  // the sale is extended in Offers.
  const badge =
    (countdown && sale && saleEndBadge(sale.ends_at, promo)) || promo.badge;

  return (
    <section className="py-10 sm:py-14">
      <div className="container">
        <Reveal variant="zoom">
          <PromoTicket promo={promo} badge={badge} countdown={countdown} />
        </Reveal>
      </div>
    </section>
  );
}

/** The coupon itself, also used for previews in the admin. */
export function PromoTicket({ promo, badge, countdown }: { promo: PromoBannerSettings; badge?: string; countdown?: React.ComponentProps<typeof Countdown> | null }) {
  return (
    <div className="ticket grid bg-accent text-accent-fg lg:grid-cols-[minmax(0,1fr)_auto]">
      <div className="px-9 py-9 sm:px-14 sm:py-12">
        <h2 className="max-w-[20ch] text-[2rem] font-semibold leading-[1.12] text-accent-fg sm:text-5xl">{promo.title}</h2>
        {promo.subtitle && <p className="mt-3 max-w-[52ch] text-base leading-relaxed text-accent-fg/85">{promo.subtitle}</p>}
      </div>
      <div className="flex flex-col items-start justify-center gap-5 border-t-2 border-dashed border-accent-fg/30 px-9 py-8 sm:px-14 lg:items-center lg:border-l-2 lg:border-t-0">
        {countdown && <Countdown {...countdown} />}
        {badge && <p className="text-base font-semibold">{badge}</p>}
        <Link href={safePromoLink(promo.button_link)} className="sheen group inline-flex h-13 items-center gap-2 rounded-full bg-brand-deep px-8 text-base font-semibold text-white transition-transform duration-200 ease-soft active:scale-[0.97]">
          {promo.button_text || "Shop now"}
          <ArrowRight className="h-[18px] w-[18px] transition-transform duration-300 ease-soft group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}

/** Days to seconds, rolling down. */
export function Countdown({ days, hours, minutes, seconds }: { days: number; hours: number; minutes: number; seconds: number }) {
  const units = [[days, "days"], [hours, "hours"], [minutes, "min"], [seconds, "sec"]] as const;
  return (
    <div role="timer" aria-label={`${days} days, ${hours} hours and ${minutes} minutes left`} className="flex gap-4 sm:gap-6">
      {units.map(([value, unit]) => (
        <span key={unit} aria-hidden="true" className="flex min-w-10 flex-col items-center">
          <RollingNumber value={String(value).padStart(2, "0")} className="text-4xl font-bold leading-none sm:text-5xl" />
          <span className="mt-1.5 text-[13px] font-medium opacity-80">{unit}</span>
        </span>
      ))}
    </div>
  );
}
