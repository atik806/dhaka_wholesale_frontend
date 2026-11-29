import useSWR from 'swr';
import { useEffect } from 'react';
import {
  fetchProducts,
  fetchFeaturedProducts,
  fetchProductBySlug,
  fetchRelatedProducts,
  fetchCategories,
  fetchCategoryBySlug,
  fetchCategoryTree,
  fetchReviewsByProduct,
  fetchPromoBanner,
  fetchRecentReviews,
  fetchWhatsAppNumbers,
  type ProductListResult,
  type ProductQueryParams,
  type PromoBannerData,
  type RecentReview,
} from '@/src/lib/api';
import type { Product, Category } from '@/src/types/product';
import { OFFER_POLL_MS } from '@/src/lib/constants';

// SWR has no `staleTime` option (that's TanStack Query) — a staleTime key was
// previously passed here and silently ignored. Freshness is governed by
// `dedupingInterval` (dedupes in-flight refetches) plus the revalidate flags.
const SWR_CONFIG = {
  revalidateOnFocus: false,
  revalidateOnReconnect: true,
  dedupingInterval: 60000,
  errorRetryCount: 2,
};

export function useProducts(params: ProductQueryParams = {}, fallbackData?: ProductListResult) {
  const key = `/products?${new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== '' && v !== 'popular')
      .map(([k, v]) => [k, String(v)])
  ).toString()}`;

  return useSWR(key, () => fetchProducts(params), {
    ...SWR_CONFIG,
    keepPreviousData: true,
    fallbackData,
  });
}

export function useFeaturedProducts(fallbackData?: Product[]) {
  return useSWR('/products/featured', () => fetchFeaturedProducts(), {
    ...SWR_CONFIG,
    fallbackData,
  });
}

export function useProduct(slug: string | null, fallbackData?: Product | null) {
  return useSWR(slug ? `/products/${slug}` : null, () => fetchProductBySlug(slug!), {
    ...SWR_CONFIG,
    keepPreviousData: true,
    fallbackData: fallbackData ?? undefined,
  });
}

export function useRelatedProducts(slug: string | null) {
  return useSWR(
    slug ? `/products/${slug}/related` : null,
    () => fetchRelatedProducts(slug!),
    { ...SWR_CONFIG, keepPreviousData: true }
  );
}

/** Storefront categories; admin screens pass includeHidden to also get Others. */
export function useCategories(fallbackData?: Category[], includeHidden = false) {
  return useSWR(includeHidden ? '/categories?all=true' : '/categories', () => fetchCategories(undefined, includeHidden), {
    ...SWR_CONFIG,
    revalidateOnFocus: true,
    fallbackData,
  });
}

export function useCategory(slug: string | null, fallbackData?: Category | null) {
  return useSWR(slug ? `/categories/${slug}` : null, () => fetchCategoryBySlug(slug!), {
    ...SWR_CONFIG,
    keepPreviousData: true,
    fallbackData: fallbackData ?? undefined,
  });
}

export function useCategoryTree() {
  return useSWR('/categories?tree=true', () => fetchCategoryTree(), {
    ...SWR_CONFIG,
    revalidateOnFocus: true,
  });
}

export function useProductReviews(productId: string | null, page = 1) {
  return useSWR(
    productId ? `/products/${productId}/reviews?page=${page}` : null,
    () => fetchReviewsByProduct(productId!, page),
    { ...SWR_CONFIG },
  );
}

export function usePromoBanner(fallbackData?: PromoBannerData | null) {
  const result = useSWR('/site-settings/promo_banner', () => fetchPromoBanner(), {
    ...SWR_CONFIG,
    fallbackData,
    revalidateOnMount: true,
    revalidateOnFocus: true,
    refreshInterval: OFFER_POLL_MS,
    dedupingInterval: 2_000,
  });
  const { mutate } = result;
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === 'dw:promo-banner-updated') void mutate();
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [mutate]);
  return result;
}

/** Storage key the admin page bumps so open storefront tabs refetch. */
export const WHATSAPP_UPDATED_KEY = 'dw:whatsapp-numbers-updated';

/**
 * Admin-managed WhatsApp support numbers. Not polled (each poll is a backend
 * invocation); refreshed on focus, on reconnect and when an admin saves in
 * another tab.
 */
export function useWhatsAppNumbers() {
  const result = useSWR('/site-settings/whatsapp_numbers', () => fetchWhatsAppNumbers(), {
    ...SWR_CONFIG,
    revalidateOnFocus: true,
    dedupingInterval: 30_000,
  });
  const { mutate } = result;
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === WHATSAPP_UPDATED_KEY) void mutate();
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [mutate]);
  return { ...result, numbers: result.data?.numbers ?? [] };
}

export function useRecentReviews(fallbackData?: RecentReview[]) {
  return useSWR('/reviews/recent', () => fetchRecentReviews(), {
    ...SWR_CONFIG,
    fallbackData,
  });
}
