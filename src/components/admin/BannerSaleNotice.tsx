"use client";

import Link from "next/link";
import useSWR from "swr";
import { fetchFlashSale } from "@/src/lib/api";
import { getOfferStatus } from "@/src/lib/offers";

/** A banner that links to the Offers page hides itself once the sale is over; say so here. */
export function BannerSaleNotice({ link }: { link: string }) {
  const { data: sale } = useSWR(link.trim() === "/offers" ? "/offers" : null, () => fetchFlashSale());
  if (!sale || (sale.enabled && getOfferStatus(sale) !== "ended")) return null;
  return (
    <p role="status" className="enter rounded-lg bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
      Shoppers do not see this banner right now: it links to the Offers page, and that sale is over. Start a new sale in <Link href="/admin/offers" className="font-bold underline underline-offset-2">Offers</Link>, or use another link such as /shop.
    </p>
  );
}
