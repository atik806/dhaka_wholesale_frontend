"use client";

import Link from "next/link";
import useSWR from "swr";
import { fetchFlashSale } from "@/src/lib/api";
import { getOfferStatus } from "@/src/lib/offers";
import { announcesSale } from "@/src/lib/promo-banner";

/** A banner that links to the Offers page shows only while a sale is running; say so here. */
export function BannerSaleNotice({ link }: { link: string }) {
  const { data: sale } = useSWR(announcesSale(link) ? "/offers" : null, () => fetchFlashSale());
  if (sale === undefined) return null;
  const status = getOfferStatus(sale ?? {});
  if (status === "live") return null;
  return (
    <p role="status" className="enter rounded-lg bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
      {status === "scheduled" ? (
        <>Shoppers will see this banner when the sale starts, and it hides itself when the sale ends.</>
      ) : (
        <>Shoppers do not see this banner right now: it links to the Offers page, and no sale is running. Start a new sale in <Link href="/admin/offers" className="font-bold underline underline-offset-2">Offers</Link>, or use another link such as /shop.</>
      )}
    </p>
  );
}
